import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up body parsing with a 10MB limit to handle base64 image uploads.
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Lazy init for Google GenAI to avoid crashing if GEMINI_API_KEY is not set immediately
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key || "",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// REST API Endpoints defined BEFORE Vite middleware

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Mock templates for immediate demo testing
app.get("/api/templates", (req, res) => {
  res.json([
    {
      id: "groceries",
      title: "Grocery Receipt (Whole Foods)",
      description: "Organic food, milk, red meat, and paper towels",
      text: `WHOLE FOODS MARKET - STORE #10404
226 EAST 57TH STREET, NEW YORK, NY 10022
PHONE: 212-642-5311

Description               Qty    Price     Total
================================================
ORGANIC BEEF RIBEYE STEAK   1    24.99     24.99  [Food]
ORGANIC WHOLE MILK 1GAL     1     6.49      6.49  [Food]
AMY'S MARGHERITA PIZZA      2     8.99     17.98  [Food]
SPINACH PREPACK BAG         1     3.99      3.99  [Food]
BOUNTY PAPER TOWELS 2PK     1     5.99      5.99  [Shopping]
ORGANIC HONEY CRISP APPLES  1.5  3.99/lb    5.99  [Food]
================================================
SUBTOTAL                                   65.43
TAX                                         1.20
TOTAL                                      66.63
ITEMS SOLD: 7
THANK YOU FOR SHOPPING AT WHOLE FOODS!`,
    },
    {
      id: "utility_bill",
      title: "Electricity & Gas Utility Statement",
      description: "Residential utility bill showing electric and gas expenditure",
      text: `CONSOLIDATED UTILITY SERVICE
STATEMENT DATE: 2026-06-15
ACCOUNT NUMBER: 9002-3921-99

SERVICE DESCRIPTION         USAGE     RATE/UNIT   AMOUNT
========================================================
RESIDENTIAL ELECTRICITY   410 kWh     $0.165/kWh  $67.65   [Utilities]
RESIDENTIAL NATURAL GAS   24 Therms   $1.15/Therm $27.60   [Utilities]
MUNICIPAL SOLID WASTE FEE   1 Unit    $14.50      $14.50   [Utilities]
========================================================
CURRENT CHARGES DUE BY 2026-07-10                 $109.75`,
    },
    {
      id: "commute",
      title: "Weekly Commuting & Transit fare",
      description: "Weekly fuel log and Uber rides to work",
      text: `EXXON MOBIL STATION #48102
DATE: 06/18/2026 08:31 AM
14.2 GALLONS REGULAR GASOLINE @ $3.85/GAL = $54.67 [Transport]

UBER TECHNOLOGIES INC.
TRIP RECEIPT - 06/19/2026
MEMBER COMMUTE (HOME TO HQ)
DISTANCE: 18.4 km @ RATE = $32.40 [Transport]

METRO DAILY COMMUTER TRANSIT PASS
QTY: 3 UN @ $5.50 = $16.50 [Transport]

TOTAL EXPENDITURE: $103.57`,
    },
  ]);
});

// Endpoint to analyze invoice/receipt/utility log with Gemini
app.post("/api/analyze", async (req, res) => {
  try {
    const { text, imageBase64, imageMimeType } = req.body;

    if (!text && !imageBase64) {
      res.status(400).json({
        success: false,
        error: "Please provide either invoice text or a receipt image to analyze.",
      });
      return;
    }

    const ai = getGenAI();
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        success: false,
        error: "GEMINI_API_KEY is not configured on the server. Please add your Gemini API key in the Settings > Secrets panel of AI Studio.",
      });
      return;
    }

    const systemInstruction = 
      "You are an expert utility, expense, and sustainability analysis intelligence. " +
      "Your goal is to parse documents (receipts, utility statements, transportation records, invoices) " +
      "or photos of receipts, extract the transaction date as `invoice_date` (in YYYY-MM-DD format if found, otherwise null), " +
      "extract the `total_cost` as a number representing the total monetary value of the document, " +
      "and extract individual line items or activities into the `items` array. " +
      "Categorize each item strictly into one of these categories: 'Food', 'Transport', 'Utilities', 'Shopping'. " +
      "Extract the `quantity` and the metric `unit` (e.g., 'kg', 'liters', 'kWh', 'km', 'units', 'Therms', 'Gallons'). " +
      "Crucially, for each item, generate a punchy, conversational, 15-word reduction suggestion as `micro_insight` " +
      "that tells the user exactly how to cut costs, save resources, or decrease their carbon footprint for that item.";

    // Assemble parts
    const parts: any[] = [];
    if (imageBase64 && imageMimeType) {
      parts.push({
        inlineData: {
          mimeType: imageMimeType,
          data: imageBase64,
        },
      });
    }
    
    // Add prompt text
    let promptText = "Analyze this receipt/bill/expenditure detail.";
    if (text) {
      promptText += ` Here is the provided text content:\n\n${text}`;
    }
    parts.push({ text: promptText });

    // Call Gemini with the strict output schema requested
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: parts,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            success: {
              type: Type.BOOLEAN,
              description: "True if parsing is successful and entries were found, false otherwise",
            },
            metadata: {
              type: Type.OBJECT,
              properties: {
                invoice_date: {
                  type: Type.STRING,
                  description: "YYYY-MM-DD format if found, otherwise null",
                },
                total_cost: {
                  type: Type.NUMBER,
                  description: "Total monetary value of the receipt/bill if applicable",
                },
              },
              required: ["invoice_date", "total_cost"],
            },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: {
                    type: Type.STRING,
                    description: "Item or activity name (e.g., Beef Ribeye, Electricity, Uber Ride)",
                  },
                  category: {
                    type: Type.STRING,
                    enum: ["Food", "Transport", "Utilities", "Shopping"],
                  },
                  quantity: {
                    type: Type.NUMBER,
                  },
                  unit: {
                    type: Type.STRING,
                    description: "e.g., kg, liters, kWh, km, units",
                  },
                  micro_insight: {
                    type: Type.STRING,
                    description: "A punchy, conversational, 15-word reduction suggestion.",
                  },
                },
                required: ["name", "category", "quantity", "unit", "micro_insight"],
              },
            },
          },
          required: ["success", "metadata", "items"],
        },
      },
    });

    const resultText = response.text?.trim() || "{}";
    try {
      const parsed = JSON.parse(resultText);
      res.json(parsed);
    } catch (parseErr) {
      console.error("Failed to parse Gemini JSON output structure.", resultText);
      res.status(500).json({
        success: false,
        error: "Failed to compile structured analysis results due to format mismatch.",
        rawOutput: resultText,
      });
    }
  } catch (error: any) {
    console.error("Gemini API call failed:", error);
    res.status(500).json({
      success: false,
      error: error.message || "An error occurred while computing receipt insights with Gemini.",
    });
  }
});

// Configure Vite integration dynamically based on environment
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running and listening on http://localhost:${PORT}`);
  });
}

setupVite().catch((err) => {
  console.error("Vite server initialization error:", err);
  process.exit(1);
});
