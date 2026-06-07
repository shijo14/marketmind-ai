import React from 'react';
import Chart from 'react-apexcharts';

export default function PredictionChart({ predictions }) {
  if (!predictions || !predictions.forecast || predictions.forecast.length === 0) {
    return (
      <div className="flex items-center justify-center h-[280px] bg-slate-900/40 rounded-xl border border-slate-800 text-slate-500">
        No forecast data available
      </div>
    );
  }

  const forecast = predictions.forecast;
  const categories = forecast.map(f => f.time);
  const predictedCloses = forecast.map(f => f.predicted_close);
  const upperBounds = forecast.map(f => f.upper_bound);
  const lowerBounds = forecast.map(f => f.lower_bound);

  const series = [
    {
      name: 'Upper Target (Bullish)',
      data: upperBounds
    },
    {
      name: 'Expected Close',
      data: predictedCloses
    },
    {
      name: 'Lower Target (Bearish)',
      data: lowerBounds
    }
  ];

  const options = {
    chart: {
      type: 'line',
      background: 'transparent',
      toolbar: { show: false },
      foreColor: '#94a3b8'
    },
    colors: ['#10b981', '#6366f1', '#ef4444'],
    stroke: {
      curve: 'smooth',
      width: [2, 3, 2],
      dashArray: [5, 0, 5] // Dashed lines for upper/lower limits
    },
    grid: {
      borderColor: 'rgba(255, 255, 255, 0.05)',
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: true } }
    },
    xaxis: {
      categories: categories,
      axisBorder: { show: false },
      axisTicks: { show: false }
    },
    yaxis: {
      labels: {
        formatter: (val) => `$${val.toLocaleString()}`
      }
    },
    legend: {
      position: 'top',
      horizontalAlign: 'center',
      labels: { colors: '#f1f5f9' }
    },
    tooltip: {
      theme: 'dark',
      x: { show: true },
      y: {
        formatter: (val) => `$${val.toLocaleString()}`
      }
    }
  };

  return (
    <div className="w-full h-full p-4 glass-panel rounded-xl">
      <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center justify-between">
        <span>7-Day ML Prediction corridor</span>
        <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
          {predictions.model_used}
        </span>
      </h3>
      <Chart options={options} series={series} type="line" height={280} />
    </div>
  );
}
