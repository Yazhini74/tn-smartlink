# ⚡ TN SmartLogix - Quick Start Guide

Get up and running in 5 minutes! 🚀

---

## 📋 Prerequisites Checklist

Before starting, ensure you have:

- [ ] **Python 3.8+** installed (`python --version`)
- [ ] **Node.js 16+** installed (`node --version`)
- [ ] **Git** installed (optional, for cloning)
- [ ] **5 GB free disk space** for dependencies
- [ ] **Two terminal windows** (or use IDE with multiple terminals)

---

## 🚀 Installation (5 Minutes)

### **Step 1: Setup Backend (2 minutes)**

```bash
# Navigate to backend folder
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Train the ML model (important!)
python train_model.py
```

**Expected output:**
```
✅ Loaded 10 records
🚀 Training RandomForest model...
✅ MODEL TRAINING COMPLETE!
📊 Training Metrics: Accuracy: 80.00%
✅ Model saved to: models/delay_model.pkl
```

### **Step 2: Start Backend Server (1 minute)**

```bash
# Still in backend folder with venv activated
python app.py
```

**Expected output:**
```
🚀 TN SmartLogix - AI Supply Chain Digital Twin
============================================================
📚 Starting FastAPI server...
   API Docs:  http://localhost:8000/docs
   ReDoc:     http://localhost:8000/redoc
   Health:    http://localhost:8000/health
============================================================
INFO:     Application startup complete
```

✅ **Backend is running!** Leave this terminal open.

### **Step 3: Setup Frontend (2 minutes)**

**Open a NEW terminal window:**

```bash
# Navigate to frontend folder
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

**Expected output:**
```
VITE v4.x.x  ready in X ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

✅ **Frontend is running!** Leave this terminal open too.

---

## 🌐 Access the Application

### Open in Browser:
```
http://localhost:5173
```

You should see the **TN SmartLogix Dashboard** with:
- 🏭 Header with branding
- 📊 Navigation tabs
- 📦 Inventory section
- 🚨 Alerts section
- And more!

---

## 📊 First Steps

### 1. **View Inventory**
- Click **📊 Dashboard** tab
- See all 10 sample orders
- View status (Shortage/Optimal/Overstock)
- Check stock coverage

### 2. **Check Alerts**
- Click **🚨 Alerts** tab
- See shortage alerts (⚠️ 4 items)
- See overstock alerts (📦 1 item)
- View recommended actions

### 3. **Try Predictions**
- Click **⚡ Predictions** tab
- Adjust distance, stock, demand, lead time
- Click "🎯 Predict Delay Risk"
- See ML prediction with confidence score

### 4. **Optimize Routes**
- Click **🚚 Routes** tab
- Select destination dealer
- Enter required quantity
- See optimal warehouse + distance

### 5. **Run Simulations**
- Click **🔬 Simulation** tab
- Adjust traffic increase slider (0-100%)
- Click "🚦 Simulate Traffic"
- See impact on delay risk

---

## 🧪 Test Everything Works

### Option 1: Quick Test (2 minutes)

```bash
# Open a third terminal window with venv activated
cd backend
python test_api.py
```

Output shows all endpoints tested with ✅ marks.

### Option 2: Integration Tests (5 minutes)

```bash
# In backend with venv activated
python integration_tests.py
```

Output shows 8 test suites with detailed results.

### Option 3: Run Demos (10 minutes)

```bash
# In backend with venv activated
python demo_scenarios.py
```

Shows 7 realistic scenarios with outputs.

---

## 🎯 Common Tasks

### Change Port

**Backend** (from 8000 to 8001):
```bash
# In app.py, change:
uvicorn.run(app, host="0.0.0.0", port=8001)
```

**Frontend** (from 5173 to 3000):
```bash
npm run dev -- --port 3000
```

### Add More Sample Data

Edit `backend/data/sample_data.csv`:
```csv
Order_ID,Part_Name,Plant_Location,...
2001,Engine Block,Chennai_Plant,...
2011,New Part,New_Plant,...  # Add here
```

Then retrain model:
```bash
python train_model.py
```

### View API Documentation

Go to: `http://localhost:8000/docs`

Try endpoints interactively with Swagger UI!

---

## 🐛 Troubleshooting

### Backend Won't Start

**Error: "Port 8000 already in use"**
```bash
# Find and kill process on port 8000
# Windows:
netstat -ano | findstr :8000
taskkill /PID <number> /F

# macOS/Linux:
lsof -i :8000
kill -9 <number>
```

**Error: "ModuleNotFoundError: sklearn"**
```bash
pip install -r requirements.txt
```

**Error: "Model not found at models/delay_model.pkl"**
```bash
python train_model.py
```

### Frontend Won't Start

**Error: "Port 5173 in use"**
```bash
npm run dev -- --port 3000
```

**Error: "Cannot connect to API"**
1. Ensure backend is running (`python app.py`)
2. Check backend is on port 8000
3. Check firewall isn't blocking port 8000

### API Not Responding

1. Make sure backend terminal shows "Application startup complete"
2. Check http://localhost:8000/health returns JSON
3. Check for error messages in backend terminal

---

## 📚 Next Steps

### Learn the System
1. Read `README.md` for full documentation
2. Run `demo_scenarios.py` to see all features
3. Check API docs at `http://localhost:8000/docs`

### Customize
1. Modify sample data in `backend/data/sample_data.csv`
2. Retrain model with your data
3. Adjust thresholds in `backend/config.py`
4. Customize UI in `frontend/src/components/`

### Deploy
1. See `README.md` > Deployment section
2. Use Docker for consistent environments
3. Deploy backend to Cloud Run / Heroku
4. Deploy frontend to Vercel / Netlify

---

## 🎓 Learning Resources

### Understanding the Code

**Backend Structure:**
- `app.py` - Main FastAPI application
- `routes/` - API endpoint definitions
- `models/delay_model.py` - ML model code
- `utils/helpers.py` - Utility functions
- `config.py` - Configuration settings

**Frontend Structure:**
- `App.jsx` - Main app component
- `components/` - React components
- `services/api.js` - API client
- `styles/` - CSS stylesheets

### API Concepts

All endpoints return JSON. Example:

```json
{
  "status": "Shortage",
  "urgency": "Critical",
  "suggested_reorder_qty": 100
}
```

### ML Concepts

Model predicts delay risk based on:
```
Distance (km) + Stock Level + Demand + Lead Time
        ↓
    RandomForst (100 trees)
        ↓
    Delay Risk: High or Low
```

---

## ✅ Verification Checklist

After setup, verify:

- [ ] Backend running on http://localhost:8000
- [ ] Frontend running on http://localhost:5173
- [ ] Can see inventory table
- [ ] Can see shortage alerts
- [ ] Can make predictions
- [ ] Can optimize routes
- [ ] Can run simulations
- [ ] API docs work at /docs

✅ **All checked?** You're ready to use TN SmartLogix!

---

## 💡 Pro Tips

1. **Keep terminals open** - Frontend and backend need to run simultaneously
2. **Hot reload** - Changes to React code auto-refresh; backend needs manual restart
3. **Use Swagger UI** - Test API endpoints at http://localhost:8000/docs before building frontend
4. **Monitor logs** - Check terminal logs for errors during development
5. **Browser console** - Check Chrome DevTools console for frontend errors (F12)

---

## 🆘 Need Help?

1. **Check logs** in terminal where app is running
2. **Read README.md** for detailed documentation
3. **Run demo_scenarios.py** to see working examples
4. **Check API docs** at http://localhost:8000/docs
5. **Review code** - Comments explain logic

---

## 🎉 Success!

You now have a fully functional AI-powered supply chain platform!

**Next time you start:**
```bash
# Terminal 1:
cd backend
venv\Scripts\activate  # or: source venv/bin/activate
python app.py

# Terminal 2:
cd frontend
npm run dev
```

Then open: http://localhost:5173

**Enjoy TN SmartLogix!** 🚀

---

<div align="center">

Made with ❤️ for Tamil Nadu Industries

[Full Documentation](README.md) | [API Reference](http://localhost:8000/docs) | [View Source](.)

</div>
