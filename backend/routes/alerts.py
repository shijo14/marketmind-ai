from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import models
import schemas
import auth
from database import get_db
import datetime
import hashlib
import requests

router = APIRouter(prefix="/api/alerts", tags=["Price Alerts"])

def send_phone_notification(topic: str, title: str, message: str, priority: str = "default"):
    """
    Pushes a notification to the ntfy.sh topic.
    The user subscribes to this topic on their phone's ntfy app.
    """
    try:
        url = f"https://ntfy.sh/{topic}"
        headers = {
            "Title": title,
            "Priority": priority,
            "Tags": "warning" if "Warning" in title else "alarm_clock,bell"
        }
        res = requests.post(url, data=message.encode('utf-8'), headers=headers, timeout=5)
        return res.status_code == 200
    except Exception as e:
        print(f"Error sending ntfy notification: {e}")
        return False

def get_user_ntfy_topic(email: str) -> str:
    """Generate a unique private topic for the user."""
    email_clean = email.strip().lower()
    hashed = hashlib.md5(email_clean.encode('utf-8')).hexdigest()[:12]
    return f"marketmind_alerts_{hashed}"

@router.get("", response_model=List[schemas.PriceAlertResponse])
def get_alerts(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """List all alerts for the current logged-in user."""
    return db.query(models.PriceAlert).filter(
        models.PriceAlert.user_id == current_user.id
    ).order_by(models.PriceAlert.created_at.desc()).all()

@router.post("", response_model=schemas.PriceAlertResponse, status_code=status.HTTP_201_CREATED)
def create_alert(
    alert: schemas.PriceAlertCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new price alert."""
    new_alert = models.PriceAlert(
        user_id=current_user.id,
        symbol=alert.symbol.upper(),
        asset_type=alert.asset_type.lower(),
        alert_type=alert.alert_type.lower(),
        target_price=float(alert.target_price),
        is_active=True,
        is_triggered=False,
        created_at=datetime.datetime.utcnow()
    )
    db.add(new_alert)
    db.commit()
    db.refresh(new_alert)
    return new_alert

@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(
    alert_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a price alert."""
    alert = db.query(models.PriceAlert).filter(
        models.PriceAlert.id == alert_id,
        models.PriceAlert.user_id == current_user.id
    ).first()

    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")

    db.delete(alert)
    db.commit()
    return

@router.put("/{alert_id}/toggle", response_model=schemas.PriceAlertResponse)
def toggle_alert(
    alert_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Toggle the active state of a price alert."""
    alert = db.query(models.PriceAlert).filter(
        models.PriceAlert.id == alert_id,
        models.PriceAlert.user_id == current_user.id
    ).first()

    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")

    alert.is_active = not alert.is_active
    # If we reactivate, mark triggered as False
    if alert.is_active:
        alert.is_triggered = False
        alert.triggered_at = None

    db.commit()
    db.refresh(alert)
    return alert

@router.post("/test-phone")
def test_phone_notification(
    current_user: models.User = Depends(auth.get_current_user)
):
    """Send a test push notification to the user's phone via ntfy."""
    topic = get_user_ntfy_topic(current_user.email)
    title = "🔔 MarketMind AI Test Alert"
    message = "Success! Your phone is now paired with MarketMind AI notifications."
    success = send_phone_notification(topic, title, message, priority="high")
    
    if success:
        return {"status": "success", "message": f"Test alert sent to topic '{topic}'"}
    else:
        raise HTTPException(status_code=500, detail="Failed to deliver push notification.")
