from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import datetime
import logging

logger = logging.getLogger(__name__)

class JobScheduler:
    def __init__(self):
        self.scheduler = BackgroundScheduler()

    def start(self):
        if not self.scheduler.running:
            self.scheduler.start()
            logger.info("Background Job Scheduler started.")

    def shutdown(self):
        if self.scheduler.running:
            self.scheduler.shutdown()
            logger.info("Background Job Scheduler stopped.")

    def add_daily_job(self, func, hour=8, minute=0, job_id=None):
        """
        Add a job to run every day at a specific time.
        Useful for daily recommendations and data syncs.
        """
        trigger = CronTrigger(hour=hour, minute=minute)
        self.scheduler.add_job(
            func,
            trigger=trigger,
            id=job_id or func.__name__,
            replace_existing=True
        )
        logger.info(f"Added daily job: {job_id or func.__name__} at {hour:02d}:{minute:02d}")

    def add_interval_job(self, func, seconds=60, job_id=None):
        """
        Add a job to run every N seconds.
        """
        from apscheduler.triggers.interval import IntervalTrigger
        trigger = IntervalTrigger(seconds=seconds)
        self.scheduler.add_job(
            func,
            trigger=trigger,
            id=job_id or func.__name__,
            replace_existing=True
        )
        logger.info(f"Added interval job: {job_id or func.__name__} running every {seconds} seconds.")

scheduler = JobScheduler()

# Define dummy jobs for now, these will be replaced with real data fetching jobs
def sync_market_data():
    logger.info(f"[{datetime.datetime.utcnow()}] Syncing market data...")

def generate_daily_recommendations():
    logger.info(f"[{datetime.datetime.utcnow()}] Generating personalized daily recommendations...")

def check_price_alerts():
    logger.info("Checking active price alerts...")
    from database import SessionLocal
    import models
    from services.market import MarketDataService
    from routes.alerts import send_phone_notification, get_user_ntfy_topic
    
    db = SessionLocal()
    try:
        active_alerts = db.query(models.PriceAlert).filter(
            models.PriceAlert.is_active == True,
            models.PriceAlert.is_triggered == False
        ).all()
        
        if not active_alerts:
            return
            
        market_service = MarketDataService()
        
        for alert in active_alerts:
            # Query live price
            if alert.asset_type == "stock":
                price_data = market_service._fetch_stock_price_live(alert.symbol)
            else:
                price_data = market_service._fetch_crypto_price_live(alert.symbol)
                
            current_price = price_data.get("price")
            if not current_price:
                continue
                
            triggered = False
            title = ""
            message = ""
            priority = "default"
            
            if alert.alert_type == "price_increase" and current_price >= alert.target_price:
                triggered = True
                title = f"⚠️ Price Warning: {alert.symbol} Increased!"
                message = f"{alert.symbol} has risen to ${current_price:,.2f}, above your target of ${alert.target_price:,.2f}."
                priority = "default"
            elif alert.alert_type == "price_decrease" and current_price <= alert.target_price:
                triggered = True
                title = f"🚨 Price Alert: {alert.symbol} Decreased!"
                message = f"{alert.symbol} has dropped to ${current_price:,.2f}, below your target of ${alert.target_price:,.2f}."
                priority = "high"
                
            if triggered:
                alert.is_triggered = True
                alert.is_active = False
                alert.triggered_at = datetime.datetime.utcnow()
                db.commit()
                
                topic = get_user_ntfy_topic(alert.user.email)
                send_phone_notification(topic, title, message, priority=priority)
                logger.info(f"Alert triggered: {title} - {message}")
    except Exception as e:
        logger.error(f"Error checking price alerts: {e}")
    finally:
        db.close()

def setup_jobs():
    scheduler.add_daily_job(sync_market_data, hour=0, minute=0)
    scheduler.add_daily_job(generate_daily_recommendations, hour=8, minute=0)
    scheduler.add_interval_job(check_price_alerts, seconds=60)
