# DataCanvas AI - MERN BI Dashboard

DataCanvas AI is a full-stack MERN business intelligence project that lets users upload CSV files, ask questions in normal English, and receive MongoDB-backed charts, tables, query history, pinned dashboard cards, and PNG chart exports.

Repository: `https://github.com/rai-wasif/MernStackAI-Project`

## Problem

Small businesses often keep useful sales, customer, and operations data in CSV files, but turning that data into charts usually requires SQL, MongoDB aggregation knowledge, Excel formulas, or a separate BI tool.

## Solution

DataCanvas AI solves this by combining a MERN dashboard with AI-assisted query planning. A user uploads a CSV, the backend cleans and stores it in MongoDB, LangChain sends the dataset schema and user question to Groq, MongoDB executes a safe aggregation pipeline, and React renders the result as a chart or table.

## Features

- JWT authentication with user-specific datasets.
- CSV upload with schema inference and row preview.
- Dynamic MongoDB collection per uploaded dataset.
- Natural-language questions powered by LangChain and Groq.
- Local fallback planner when `GROQ_API_KEY` is not configured.
- Safe read-only MongoDB aggregation sanitizer.
- Bar, line, pie, and table visualizations with Recharts.
- Query history and cached query plans.
- Pinned dashboard charts that re-run from MongoDB.
- PNG chart export with `html2canvas`.
- Simple line-chart forecasting with linear regression.
- Final PDF project report generated with `pdfkit`.

## Screenshots

### Dataset Workspace

![Dataset workspace](docs/screenshots/datasets-overview.png)

### Dataset Schema And Preview

![Dataset schema and preview](docs/screenshots/dataset-schema-preview.png)

### AI Bar Chart Result

![AI bar chart result](docs/screenshots/ai-bar-chart-result.png)

### AI Line Chart And Forecast

![AI line chart and forecast](docs/screenshots/ai-line-chart-forecast.png)

### Pinned Dashboard

![Pinned dashboard](docs/screenshots/pinned-dashboard.png)

## Tech Stack

Frontend:

- React
- Vite
- Axios
- Recharts
- html2canvas
- lucide-react

Backend:

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- Multer
- csv-parse
- Zod
- bcryptjs
- JSON Web Tokens
- LangChain
- Groq

Documentation:

- PDFKit
- Markdown

## Project Structure

```text
MernStack/
  client/
    public/
    src/
      api/
      assets/
      components/
      context/
      hooks/
      App.jsx
      main.jsx
  server/
    scripts/
    src/
      config/
      middleware/
      models/
      routes/
      services/
      app.js
      index.js
  docs/
    screenshots/
    week1-progress.json
    Final Project PDF.pdf
  scripts/
    update-progress-pdf.js
  sales_data.csv
  package.json
  README.md
```

## Main Frontend Files

- `client/src/main.jsx` starts the React app.
- `client/src/App.jsx` switches between authentication and dashboard views.
- `client/src/api/client.js` configures Axios and attaches the JWT token.
- `client/src/context/AuthContext.jsx` manages register, login, logout, and current user state.
- `client/src/components/Dashboard.jsx` is the protected workspace shell.
- `client/src/components/DatasetUpload.jsx` uploads CSV files with `FormData`.
- `client/src/components/DatasetDetails.jsx` shows schema, preview rows, and the AI query panel.
- `client/src/components/QueryPanel.jsx` sends natural-language questions and displays history.
- `client/src/components/ChartCard.jsx` renders Recharts charts, exports PNGs, and adds forecasting.
- `client/src/components/PinnedDashboard.jsx` displays saved dashboard charts.

## Main Backend Files

- `server/src/index.js` starts the API server.
- `server/src/app.js` wires middleware, routes, CORS, and error handling.
- `server/src/config/db.js` connects to MongoDB Atlas.
- `server/src/routes/authRoutes.js` handles register, login, and current user.
- `server/src/routes/datasetRoutes.js` handles CSV upload, preview, and delete.
- `server/src/routes/queryRoutes.js` runs natural-language questions.
- `server/src/routes/historyRoutes.js` returns previous questions.
- `server/src/routes/pinRoutes.js` saves and reloads dashboard chart pins.
- `server/src/services/csvService.js` reads, cleans, and infers CSV data types.
- `server/src/services/queryPlanner.js` uses LangChain and Groq to create MongoDB aggregation plans.
- `server/src/services/pipelineSanitizer.js` blocks unsafe MongoDB stages.
- `server/src/services/queryRunner.js` executes safe pipelines and saves history/cache.
- `server/src/services/chartService.js` converts result rows into chart metadata.

## How The AI Workflow Works

1. The user asks a question such as `show unit_price over time as a line chart`.
2. The backend loads the selected dataset metadata and schema.
3. LangChain sends a system prompt plus the user question to Groq.
4. Groq returns JSON with a MongoDB aggregation pipeline, chart type, and explanation.
5. The sanitizer allows only read-only aggregation stages.
6. MongoDB runs the safe pipeline against the selected dataset collection.
7. The backend returns rows plus chart metadata.
8. React renders the result with Recharts.

The app sends schema and examples to the AI, not the full CSV file.

## How CSV Upload Works

1. The frontend sends the selected CSV as multipart `FormData`.
2. Multer receives the file in memory as `req.file.buffer`.
3. `csv-parse` reads the text with headers enabled.
4. Headers are normalized into safe field names.
5. Values are cleaned into strings, numbers, dates, booleans, or null.
6. The first 50 rows are sampled for schema inference.
7. Rows are inserted into a user-specific MongoDB collection.
8. Dataset metadata is stored with Mongoose.

## How Charts Are Generated

The AI does not draw the chart directly. It creates a MongoDB aggregation pipeline. MongoDB returns grouped data, `chartService` selects the category key and numeric value key, then Recharts renders the chart in React.

Example returned data:

```json
[
  { "_id": "Student", "total": 9200 },
  { "_id": "VIP", "total": 7800 }
]
```

## Local Ports

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

## Environment Setup

Create real environment files from the examples:

```bash
copy server\.env.example server\.env
copy client\.env.example client\.env
```

For PowerShell:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Update `server/.env`:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
```

Update `client/.env` if needed:

```env
VITE_API_URL=http://localhost:5000/api
```

Never upload real `.env` files to GitHub.

## Run Locally

Install all dependencies:

```bash
npm run install:all
```

Start frontend and backend together:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## Use This Project Later After GitHub Upload

When you want to use the project again on another computer:

1. Clone the repository:

```bash
git clone https://github.com/rai-wasif/MernStackAI-Project.git
cd MernStackAI-Project
```

2. Install dependencies:

```bash
npm run install:all
```

3. Create environment files:

```bash
copy server\.env.example server\.env
copy client\.env.example client\.env
```

4. Add your own MongoDB Atlas URI, JWT secret, and Groq API key in `server/.env`.

5. Start the project:

```bash
npm run dev
```

6. Register a new account, upload `sales_data.csv`, and ask a question.

## Demo Questions

```text
show me revenue by city as a bar chart
show customer_segment share as a pie chart
show unit_price over time as a line chart
count records by customer_segment
top 5 products by revenue
list top 10 rows by unit_price
```

## Useful Commands

```bash
npm run dev
npm run build
npm run docs:pdf
npm run check:csv --prefix server
npm run lint --prefix client
```

## API Routes

- `GET /api/health` checks API and database status.
- `POST /api/auth/register` creates an account.
- `POST /api/auth/login` logs in and returns a JWT.
- `GET /api/auth/me` returns the current user.
- `GET /api/datasets` lists uploaded datasets.
- `POST /api/datasets` uploads a CSV.
- `GET /api/datasets/:id` returns schema and preview rows.
- `DELETE /api/datasets/:id` deletes a dataset and related analytics.
- `POST /api/queries` asks a natural-language question.
- `GET /api/history` returns recent questions.
- `GET /api/pins` returns pinned dashboard charts.
- `POST /api/pins` saves a chart.
- `DELETE /api/pins/:id` removes a saved chart.

## Project Report PDF

The final report is available here:

[docs/Final Project PDF.pdf](docs/Final%20Project%20PDF.pdf)

Regenerate it with:

```bash
npm run docs:pdf
```

## Future Enhancements

- Add role-based access control for admin and normal users.
- Add refresh tokens and stronger session management.
- Add automated tests for API routes, CSV parsing, and query sanitization.
- Add drag-and-drop dashboard layout customization.
- Add more chart types such as area, scatter, stacked bar, and heatmap.
- Add advanced filtering before asking AI questions.
- Add multi-dataset joins through a controlled semantic layer.
- Add streaming AI responses and live query progress.
- Add production deployment configuration for Vercel, Render, Railway, or Docker.
- Add audit logs for uploaded files, queries, pins, and user actions.

## Security Notes

- `.env`, `node_modules`, build outputs, logs, and coverage files are ignored.
- Real MongoDB and Groq credentials should never be committed.
- AI-generated MongoDB pipelines are sanitized before execution.
- Unsafe stages such as `$out`, `$merge`, `$lookup`, `$where`, and `$function` are blocked.

