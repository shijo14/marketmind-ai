import os
import requests
from typing import Dict, Any, List
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

class SentimentService:
    def __init__(self):
        # Local VADER Analyzer
        self.vader = SentimentIntensityAnalyzer()
        # Hugging Face token for FinBERT
        self.hf_token = os.getenv("HUGGINGFACE_API_KEY", "")
        self.finbert_model_url = "https://api-inference.huggingface.co/models/yiyanghkust/finbert-tone"

    def analyze_text(self, text: str) -> float:
        """
        Analyzes financial text and returns a sentiment score between -1.0 (extreme bearish)
        and +1.0 (extreme bullish). 
        Utilizes Hugging Face FinBERT (Cloud GPU) if token is present, falling back to VADER.
        """
        if not text:
            return 0.0

        if self.hf_token:
            try:
                headers = {"Authorization": f"Bearer {self.hf_token}"}
                payload = {"inputs": text[:512]} # Limit length for API
                response = requests.post(self.finbert_model_url, headers=headers, json=payload, timeout=4)
                
                if response.status_code == 200:
                    result = response.json()
                    # FinBERT returns structure: [[{"label": "Positive", "score": 0.9}, {"label": "Neutral", "score": 0.05}...]]
                    if isinstance(result, list) and len(result) > 0 and isinstance(result[0], list):
                        scores = {item["label"].upper(): item["score"] for item in result[0]}
                        # Map labels (POSITIVE, NEGATIVE, NEUTRAL) to -1.0 to 1.0 range
                        pos = scores.get("POSITIVE", 0.0)
                        neg = scores.get("NEGATIVE", 0.0)
                        # Score represents net positive bias
                        return round(pos - neg, 2)
            except Exception:
                # Fall through to VADER on any network error or rate limit
                pass

        # VADER Fallback
        vader_scores = self.vader.polarity_scores(text)
        return round(vader_scores.get("compound", 0.0), 2)

    def analyze_news_sentiment(self, news_items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Takes a list of news items and appends a "sentiment_score" (-1 to 1)
        and a text label ("Bullish", "Bearish", "Neutral") to each item.
        """
        analyzed_items = []
        for item in news_items:
            content_to_analyze = f"{item.get('title', '')}. {item.get('summary', '')}"
            score = self.analyze_text(content_to_analyze)
            
            if score >= 0.2:
                label = "Bullish"
            elif score <= -0.2:
                label = "Bearish"
            else:
                label = "Neutral"
                
            analyzed_items.append({
                **item,
                "sentiment_score": score,
                "sentiment_label": label
            })
        return analyzed_items
