import { AnalyzedReceipt } from "./types";

export const PRELOADED_RECEIPTS: AnalyzedReceipt[] = [
  {
    id: "preloaded_groceries",
    title: "Whole Foods Premium Grocery Log",
    invoice_date: "2026-06-18",
    total_cost: 66.63,
    parsedAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(), // 36 hours ago
    rawTextUsed: `WHOLE FOODS MARKET - STORE #10404
================================================
ORGANIC BEEF RIBEYE STEAK   1    24.99     24.99  [Food]
ORGANIC WHOLE MILK 1GAL     1     6.49      6.49  [Food]
AMY'S MARGHERITA PIZZA      2     8.99     17.98  [Food]
SPINACH PREPACK BAG         1     3.99      3.99  [Food]
BOUNTY PAPER TOWELS 2PK     1     5.99      5.99  [Shopping]
ORGANIC HONEY CRISP APPLES  1.5  3.99/lb    5.99  [Food]`,
    items: [
      {
        name: "Organic Beef Ribeye Steak",
        category: "Food",
        quantity: 1,
        unit: "units",
        micro_insight: "Swap beef for poultry once weekly to slash average grocery carbon footprint by 30%."
      },
      {
        name: "Organic Whole Milk 1 Gal",
        category: "Food",
        quantity: 1,
        unit: "units",
        micro_insight: "Try oat milk alternative occasionally to reduce dairy-related greenhouse emissions significantly."
      },
      {
        name: "Amy's Margherita Pizza",
        category: "Food",
        quantity: 2,
        unit: "units",
        micro_insight: "Convenience meals cost 40% more. Home batch assembly offers higher savings."
      },
      {
        name: "Spinach Prepack Bag",
        category: "Food",
        quantity: 1,
        unit: "units",
        micro_insight: "Re-crisp spinach in cold water rather than discarding to prevent excess meal waste."
      },
      {
        name: "Bounty Paper Towels 2-Pack",
        category: "Shopping",
        quantity: 1,
        unit: "units",
        micro_insight: "Transition to microfiber cloth towels to bypass paper consumption charges completely."
      },
      {
        name: "Organic Honey Crisp Apples",
        category: "Food",
        quantity: 1.5,
        unit: "lbs",
        micro_insight: "Purchase seasonal regional apples to reduce long-haul logistical food freight emissions."
      }
    ]
  },
  {
    id: "preloaded_utilities",
    title: "ConEd Power & Gas Statement",
    invoice_date: "2026-06-15",
    total_cost: 109.75,
    parsedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
    rawTextUsed: `CONSOLIDATED UTILITY SERVICE
========================================================
RESIDENTIAL ELECTRICITY   410 kWh     $0.165/kWh  $67.65   [Utilities]
RESIDENTIAL NATURAL GAS   24 Therms   $1.15/Therm $27.60   [Utilities]
MUNICIPAL SOLID WASTE FEE   1 Unit    $14.50      $14.50   [Utilities]`,
    items: [
      {
        name: "Residential Electricity",
        category: "Utilities",
        quantity: 410,
        unit: "kWh",
        micro_insight: "Unplug standby electronic transformers; idle power drains accounts for up to 10% of utility bills."
      },
      {
        name: "Residential Natural Gas",
        category: "Utilities",
        quantity: 24,
        unit: "Therms",
        micro_insight: "Lower heat thermostat 2 degrees to achieve an automatic 6% savings on thermal fuel bills."
      },
      {
        name: "Municipal Solid Waste Fee",
        category: "Utilities",
        quantity: 1,
        unit: "units",
        micro_insight: "Maximize home composting and secondary recycling loops to downsize physical landfill trash contributions."
      }
    ]
  },
  {
    id: "preloaded_transit",
    title: "Weekly Fuel Log & Ride Sharing",
    invoice_date: "2026-06-18",
    total_cost: 103.57,
    parsedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    rawTextUsed: `EXXON MOBIL STATION #48102
DATE: 06/18/2026 08:31 AM
14.2 GALLONS REGULAR GASOLINE @ $3.85/GAL = $54.67 [Transport]

UBER TECHNOLOGIES INC.
TRIP RECEIPT - 06/19/2026
MEMBER COMMUTE (HOME TO HQ)
DISTANCE: 18.4 km @ RATE = $32.40 [Transport]

METRO DAILY COMMUTER TRANSIT PASS
QTY: 3 UN @ $5.50 = $16.50 [Transport]`,
    items: [
      {
        name: "Regular Gasoline Fueling",
        category: "Transport",
        quantity: 14.2,
        unit: "Gallons",
        micro_insight: "Perform regular vehicle tire inflation checks to boost gasoline combustion efficiency by 3%."
      },
      {
        name: "Uber Office Transit Trip",
        category: "Transport",
        quantity: 18.4,
        unit: "km",
        micro_insight: "Select UberX Share or combine train linkages to shave 50% from transportation fees."
      },
      {
        name: "Metro Transit Daily Pass",
        category: "Transport",
        quantity: 3,
        unit: "units",
        micro_insight: "Utilize pre-tax regional transit subsidy benefits to lower transit costs even further."
      }
    ]
  }
];
