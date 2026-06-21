import { CategoryType, AnalyzedItem } from "./types";

/**
 * Smart carbon footprint calculator (estimates kg CO2e based on item category, quantity, unit, and title)
 */
export function calculateItemCarbon(item: { name: string; category: CategoryType; quantity: number; unit: string }): number {
  const qty = item.quantity || 1;
  const unit = (item.unit || "units").toLowerCase().trim();
  const name = (item.name || "").toLowerCase().trim();

  // TRANSPORT CATEGORY EMISSION FACTORS
  if (item.category === "Transport") {
    if (unit.includes("gallon") || unit === "gal") {
      return qty * 8.89; // kg CO2e per gallon of regular gasoline
    }
    if (unit.includes("liter") || unit === "l") {
      return qty * 2.31; // kg CO2e per liter of gasoline
    }
    if (unit === "km") {
      // average passenger car direct + indirect emissions
      if (name.includes("train") || name.includes("subway") || name.includes("metro")) {
        return qty * 0.04; 
      }
      return qty * 0.17; 
    }
    if (unit.includes("mile") || unit === "mi") {
      if (name.includes("train") || name.includes("subway") || name.includes("metro")) {
        return qty * 0.06;
      }
      return qty * 0.27;
    }
    // Passenger flights or generic trips
    if (name.includes("flight") || name.includes("plane") || name.includes("aviation")) {
      return qty * 250.0; // Passenger flight medium haul estimate
    }
    if (name.includes("train") || name.includes("transit") || name.includes("metro")) {
      return qty * 1.5; // per ticket
    }
    return qty * 5.0; // generic transport unit
  }

  // UTILITIES CATEGORY EMISSION FACTORS
  if (item.category === "Utilities") {
    if (unit === "kwh") {
      return qty * 0.38; // US national grid average CO2 per kWh
    }
    if (unit.includes("therm")) {
      return qty * 5.3; // kg CO2 per therm of natural gas
    }
    if (name.includes("water") || unit.includes("gallon") || unit.includes("gal")) {
      return qty * 0.003; // water is very low but present
    }
    if (name.includes("waste") || name.includes("trash") || name.includes("garbage")) {
      return qty * 18.5; // average municipal waste bag landfill footprint
    }
    if (name.includes("electricity") || name.includes("power")) {
      return qty * 0.38;
    }
    return qty * 15.0; // generic utility bill block
  }

  // FOOD CATEGORY EMISSION FACTORS (Beef vs Chicken vs Plant-based)
  if (item.category === "Food") {
    const isBeef = name.includes("beef") || name.includes("ribeye") || name.includes("steak") || name.includes("veal") || name.includes("lamb") || name.includes("mutton");
    const isPorkOrPoultry = name.includes("pork") || name.includes("chicken") || name.includes("poultry") || name.includes("turkey") || name.includes("meat");
    const isDairy = name.includes("milk") || name.includes("cheese") || name.includes("cream") || name.includes("butter") || name.includes("yogurt") || name.includes("dairy");
    const isPlantBased = name.includes("apple") || name.includes("spinach") || name.includes("organic") || name.includes("vegetable") || name.includes("fruit") || name.includes("salad") || name.includes("tomato") || name.includes("banana") || name.includes("vegan");

    let factor = 2.2; // default food item factor

    if (isBeef) {
      factor = 27.0; // beef has a massive carbon footprint (~27kg CO2e per kg)
    } else if (isPorkOrPoultry) {
      factor = 6.0; // poultry / pork (~6kg CO2e per kg)
    } else if (isDairy) {
      factor = 3.2; // dairy impacts
    } else if (isPlantBased) {
      factor = 0.6; // fruits & veg are extremely low (~0.6kg CO2e per kg)
    }

    // Adjust factor based on units/weight
    if (unit.includes("lb") || unit === "lbs") {
      return qty * factor * 0.454; // convert lb to kg factor
    }
    return qty * factor;
  }

  // SHOPPING CATEGORY EMISSION FACTORS (Fast fashion, electronics vs simple household products)
  if (item.category === "Shopping") {
    const isElectronics = name.includes("phone") || name.includes("laptop") || name.includes("ipad") || name.includes("charger") || name.includes("tech") || name.includes("tv") || name.includes("device");
    const isClothing = name.includes("jeans") || name.includes("shirt") || name.includes("shoes") || name.includes("jacket") || name.includes("apparel") || name.includes("dress");
    const isPaperOrSingleUse = name.includes("paper") || name.includes("plastic") || name.includes("cup") || name.includes("towel") || name.includes("bag");

    if (isElectronics) {
      return qty * 85.0; // High fabrication lifecycle emissions
    }
    if (isClothing) {
      return qty * 11.5; // Fashion manufacturing average
    }
    if (isPaperOrSingleUse) {
      return qty * 1.8;
    }
    return qty * 3.5; // generic shopping item
  }

  return qty * 2.5; // global generic fallback
}

/**
 * Returns a human-friendly equivalent comparison for a given carbon score (kg CO2e)
 */
export function getCarbonComparison(kgCO2: number): { text: string; icon: string } {
  if (kgCO2 > 500) {
    const flights = (kgCO2 / 120).toFixed(1);
    return {
      text: `Equates to a private flight over ${flights} medium city-to-city hops`,
      icon: "✈️"
    };
  }
  if (kgCO2 > 100) {
    const trees = Math.ceil(kgCO2 / 22);
    return {
      text: `Requires ${trees} full-grown trees a whole year to offset this footprint`,
      icon: "🌳"
    };
  }
  if (kgCO2 > 20) {
    const smartphoneCharges = Math.floor(kgCO2 * 121.5);
    return {
      text: `Equivalent to charging ${smartphoneCharges.toLocaleString()} smartphones from zero`,
      icon: "📱"
    };
  }
  const milesDriven = (kgCO2 * 2.5).toFixed(1);
  return {
    text: `Equivalent to driving ${milesDriven} miles in a typical gasoline sedan`,
    icon: "🚗"
  };
}

/**
 * Get category sustainability scoring/feedback
 */
export function getProgressTier(totalKG: number): { title: string; desc: string; color: string } {
  if (totalKG < 80) return { title: "Low Carbon Champion", desc: "Your activities are aligned with a stable climate trajectory (<2 tonnes/year personal equivalent limit)!", color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/5" };
  if (totalKG < 250) return { title: "Climate Sentinel", desc: "Moderate carbon impact. Check the Quest Board of micro-challenges to shave off those last few kilos.", color: "text-blue-400 border-blue-500/30 bg-blue-500/5" };
  return { title: "Heavy Carbon Strainer", desc: "Elevated emissions detected. Target red categories and apply seasonal lifestyle changes to restore equilibrium.", color: "text-amber-400 border-amber-500/30 bg-amber-500/5" };
}
