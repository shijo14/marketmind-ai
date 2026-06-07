import os
import google.generativeai as genai
from typing import Dict, Any, List

class AIService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel('gemini-1.5-flash')
        else:
            self.model = None

    def generate_daily_recommendation(self, portfolio_summary: Dict[str, Any], market_summary: Dict[str, Any]) -> str:
        """
        Generate a personalized daily recommendation based on the user's portfolio and overall market context.
        """
        if not self.model:
            return "Gemini API key is not configured. Please add GEMINI_API_KEY to your .env file to enable personalized daily recommendations."

        prompt = f"""
        You are MarketMind AI, an expert financial advisor and market analyst.
        Review the following user portfolio summary and current market context.
        Provide a concise, 3-paragraph daily briefing.
        1. Summarize their portfolio performance and highlight any critical movements.
        2. Give an overview of the broader market sentiment and top movers.
        3. Provide one actionable piece of advice or recommendation (e.g., hold a specific asset, take profits, or look into a trending sector).
        
        User Portfolio Summary:
        {portfolio_summary}
        
        Market Context:
        {market_summary}
        
        Write in a professional, slightly enthusiastic tone. Keep it under 250 words.
        """
        
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            return f"Failed to generate recommendations: {str(e)}"

    def chat_with_assistant(self, message: str, context: str = "") -> str:
        """
        Conversational assistant endpoint.
        """
        if not self.model:
            return "Gemini API key is missing. I cannot process your chat right now."
            
        prompt = f"""
        You are MarketMind AI, an intelligent financial assistant.
        The user has asked you a question or said something.
        
        Market/Portfolio Context (if any):
        {context}
        
        User's Message:
        {message}
        
        Respond helpfully, concisely, and accurately.
        """
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            return "I'm having trouble connecting to my brain right now."

    def generate_top_picks(self, market_summary: Dict[str, Any]) -> str:
        """
        Generate top 3 asset recommendations based on market data, returning a JSON string.
        """
        if not self.model:
            FALLBACK_PICKS = [
            {
                "symbol": "AAPL",
                "asset_type": "stock",
                "name": "Apple Inc.",
                "thesis": "Consistent revenue growth driven by iPhone and Services segments. Strong buy at current levels with upcoming product launches expected to boost sentiment."
            },
            {
                "symbol": "BTC",
                "asset_type": "crypto",
                "name": "Bitcoin",
                "thesis": "Institutional adoption continues to grow post-ETF approvals. Bitcoin remains the dominant crypto store of value with a capped supply of 21 million coins."
            },
            {
                "symbol": "NVDA",
                "asset_type": "stock",
                "name": "NVIDIA Corp.",
                "thesis": "AI infrastructure demand is accelerating NVDA's data center revenues at an unprecedented pace, making it the backbone of the AI revolution."
            }
        ]
        import json
        return json.dumps(FALLBACK_PICKS)

            
        prompt = f"""
        You are an expert financial analyst. Review this market summary:
        {market_summary}
        
        Select exactly 3 assets (mix of stocks and crypto if possible) that look like the best investment opportunities right now based on momentum, price, or sentiment.
        
        Return ONLY a raw JSON array of objects. Do not use markdown code blocks like ```json. Just raw text.
        Format:
        [
          {{
            "symbol": "BTC",
            "asset_type": "crypto",
            "name": "Bitcoin",
            "thesis": "Short 1-2 sentence reason why this is a good buy."
          }}
        ]
        """
        try:
            response = self.model.generate_content(prompt)
            # Clean up potential markdown formatting from Gemini
            text = response.text.strip()
            if text.startswith("```json"):
                text = text[7:]
            if text.startswith("```"):
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]
            return text.strip()
        except Exception as e:
            return '[]'

ai_agent = AIService()
