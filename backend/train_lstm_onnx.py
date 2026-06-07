"""
Google Colab LSTM Model Training & ONNX Export Script
===================================================

Copy and paste this script into a Google Colab notebook cell.
Make sure to select a GPU runtime (Runtime -> Change runtime type -> T4 GPU) for fast training.

Dependencies to install in Colab:
!pip install torch onnx pandas numpy
"""

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.optim as optim

# 1. Define the LSTM Neural Network
class LSTMForecaster(nn.Module):
    def __init__(self, input_dim=1, hidden_dim=64, num_layers=2, output_dim=1):
        super(LSTMForecaster, self).__init__()
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        
        self.lstm = nn.LSTM(input_dim, hidden_dim, num_layers, batch_first=True, dropout=0.2)
        self.fc = nn.Linear(hidden_dim, output_dim)
        
    def forward(self, x):
        # Initialize hidden and cell states
        h0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        c0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        
        # Forward propagate LSTM
        out, _ = self.lstm(x, (h0, c0))
        # Take the output of the last time step
        out = self.fc(out[:, -1, :])
        return out

def train_and_export():
    print("Generating simulated training dataset...")
    # Generate a random walk series of 1000 prices representing stock/crypto close history
    np.random.seed(42)
    steps = 1000
    returns = np.random.normal(0.001, 0.02, steps)
    prices = 100.0 * np.cumprod(1 + returns)
    
    # Scale sequence chunks to start from 1.0 (improving model scale-invariance)
    seq_length = 10
    X_data = []
    y_data = []
    
    for i in range(len(prices) - seq_length):
        seq = prices[i : i + seq_length].copy()
        target = prices[i + seq_length]
        # Normalize relative to starting price of sequence
        base = seq[0]
        X_data.append(seq / base)
        y_data.append(target / base)
        
    X = np.array(X_data, dtype=np.float32).reshape(-1, seq_length, 1)
    y = np.array(y_data, dtype=np.float32).reshape(-1, 1)
    
    # Convert to PyTorch tensors
    X_tensor = torch.from_numpy(X)
    y_tensor = torch.from_numpy(y)
    
    # 2. Instantiate Model and Train
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training model on: {device}")
    
    model = LSTMForecaster().to(device)
    criterion = nn.MSELoss()
    optimizer = optim.Adam(model.parameters(), lr=0.005)
    
    X_tensor, y_tensor = X_tensor.to(device), y_tensor.to(device)
    
    model.train()
    epochs = 150
    batch_size = 32
    
    for epoch in range(epochs):
        # Mini-batch training
        permutation = torch.randperm(X_tensor.size(0))
        epoch_loss = 0.0
        
        for i in range(0, X_tensor.size(0), batch_size):
            indices = permutation[i:i+batch_size]
            batch_x, batch_y = X_tensor[indices], y_tensor[indices]
            
            optimizer.zero_grad()
            outputs = model(batch_x)
            loss = criterion(outputs, batch_y)
            loss.backward()
            optimizer.step()
            epoch_loss += loss.item() * batch_x.size(0)
            
        if (epoch + 1) % 25 == 0 or epoch == 0:
            print(f"Epoch {epoch+1}/{epochs} - Loss: {epoch_loss / X_tensor.size(0):.6f}")
            
    # 3. Export to ONNX
    model.eval()
    dummy_input = torch.randn(1, seq_length, 1).to(device)
    model_output_path = "lstm_model.onnx"
    
    print(f"Exporting model to {model_output_path}...")
    torch.onnx.export(
        model,
        dummy_input,
        model_output_path,
        export_params=True,
        opset_version=11,
        do_constant_folding=True,
        input_names=['input'],
        output_names=['output'],
        dynamic_axes={'input': {0: 'batch_size'}, 'output': {0: 'batch_size'}}
    )
    print("Export Complete! You can now download 'lstm_model.onnx' from Colab and place it in your 'backend/' folder.")

if __name__ == "__main__":
    train_and_export()
