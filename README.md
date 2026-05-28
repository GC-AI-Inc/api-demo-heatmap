# Contract Risk Heatmap

Upload a contract and get a structured risk analysis with severity levels, clause references, and suggested redlines. Powered by the [GC AI API](https://docs.gc.ai/api-reference/introduction).

<img width="1600" height="2400" alt="image" src="https://github.com/user-attachments/assets/de119330-22d5-436c-bfd3-1100e9595c22" />

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), paste your GC AI API key, and drop a contract PDF.

## How it works

1. **Upload** the contract via `POST /files`, poll until ready
2. **Analyze** with a structured prompt via `POST /chat/completions` requesting JSON risk objects
3. **Display** the response as a severity-sorted heatmap

All API calls go from the browser through a Vite dev proxy to `app.gc.ai/api/external/v1`. The API key lives in your browser's localStorage.

## Get an API key

1. An org admin opens **Settings > API** and enables **Allow team to create personal API keys**
2. Open **Settings > API > Personal API Keys** and click **+ Create API Key**
3. Copy the key (it's only shown once)

[Full API docs](https://docs.gc.ai/api-reference/introduction)

## Tutorial

Follow the step-by-step tutorial: [Contract Risk Heatmap](https://docs.gc.ai/api-reference/examples/contract-risk-heatmap)
