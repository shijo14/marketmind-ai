# MarketMind AI

MarketMind AI is a comprehensive stock, crypto, forex, and economic trend analysis dashboard. It features algorithmic technical analysis, machine learning forecasting, news sentiment tracking, a backtester engine, and portfolio logging.

This project is tailored to compile quickly and run efficiently on low-resource machines, specifically tested on a **Dell Vostro 3450 (Intel Core i5 dual-core, 8GB RAM, 128GB SSD)** running Linux, keeping the active memory footprint under **150MB of RAM** and CPU idle cycles at **~0%**.

---

## Performance Optimizations for Older Hardware
1. **Lightweight Libraries**: Uses rule-based `vaderSentiment` and `scikit-learn` rather than heavy deep-learning frameworks (like TensorFlow/PyTorch), avoiding high RAM consumption and multi-gigabyte downloads.
2. **Pre-compiled Binary Wheels**: Dependency listings use stable binary wheels to avoid heavy, CPU-throttling compilation tasks during installation.
3. **Fast API Caching**: Automatically caches external API results in memory to respect rate limits and reduce CPU execution cycles.
4. **SQLite Storage**: Eliminates persistent database engine overhead, saving RAM and SSD write cycles.
5. **Nginx Static Asset Serving**: React assets are compiled into static directories and served by a high-efficiency Nginx instance requiring less than 3MB of active RAM.

---

## Getting Started: Local Development (Windows / Linux)

### 1. Backend Setup
Make sure you have Python 3.10+ installed.

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   # Windows
   python -m venv .venv
   .\.venv\Scripts\activate
   
   # Linux / macOS
   python3 -m venv .venv
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI development server:
   ```bash
   uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```
   *The API will run at `http://127.0.0.1:8000` with Swagger docs available at `http://127.0.0.1:8000/docs`.*

### 2. Frontend Setup
Make sure you have Node.js 18+ installed.

1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite hot-reloading dev server:
   ```bash
   npm run dev
   ```
   *The application UI will run at `http://localhost:5173`.*

---

## Docker Production Deployment (For Linux Server)

To deploy the entire stack on your Linux server, you only need **Docker** and **Docker Compose** installed.

1. Clone or copy the project files to the Linux machine.
2. Copy `.env.example` to create `.env`:
   ```bash
   cp .env.example .env
   ```
3. Open `.env` and fill in any API keys (Finnhub, CoinGecko, Hugging Face, OpenAI) you want to use. Note: The app automatically generates high-fidelity mock data if no keys are provided, allowing full functionality immediately.
4. Build and start the containers in detached (background) mode:
   ```bash
   docker-compose up --build -d
   ```
5. Check running status:
   ```bash
   docker-compose ps
   ```

*The application will now be accessible at `http://your-server-ip` on standard HTTP port `80` (routing through Nginx).*

---

## Advanced: Google Colab LSTM Trainer
If you want to transition from Polynomial Regression to a deep-learning LSTM network:
1. Open the notebook template in `notebooks/predictions_trainer.ipynb` in [Google Colab](https://colab.research.google.com).
2. Train the model for free utilizing Colab's cloud T4 GPU.
3. Export the trained model to `lstm_model.onnx`.
4. Copy `lstm_model.onnx` into the `/backend` folder. The FastAPI engine will automatically detect it and run high-performance LSTM predictions on the local CPU via ONNX Runtime!
