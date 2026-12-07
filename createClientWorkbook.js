const fs = require("fs");
const path = require("path");
const { generateWorkbookFile } = require("./neto_xlsx_bridge");

const PRIVATE_DIR = path.resolve(__dirname, "private_files");

function normalizePlan(rawPlan) {
  const val = String(rawPlan || "basic")
    .trim()
    .toLowerCase();
  if (val === "family-pro" || val === "family_pro" || val === "familypro") {
    return "family-pro";
  }
  if (val === "pro") {
    return "pro";
  }
  return "basic";
}

function toNum(val) {
  if (val === "" || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function sanitizeIdPart(raw) {
  const cleaned = String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned || `${Date.now()}`;
}

async function createClientWorkbook(input = {}) {
  if (!input || typeof input !== "object") {
    throw new Error("נתוני הזמנה לא תקינים");
  }

  const plan = normalizePlan(input.plan);
  const householdName = String(input.household_name || "").trim();
  const activePeriod = String(input.active_period || "12/2026").trim();

  const incomePrimary = toNum(input.income_1 ?? input.primary_income);
  const incomeSecondary = toNum(input.income_2 ?? input.secondary_income);
  const rawNetIncome = toNum(input.net_income);

  const combinedIncome =
    rawNetIncome !== null
      ? rawNetIncome
      : (incomePrimary || 0) + (incomeSecondary || 0) > 0
      ? (incomePrimary || 0) + (incomeSecondary || 0)
      : null;

  const fixedHousing = toNum(input.fixed_housing);
  const fixedUtilities = toNum(input.fixed_utilities);
  const fixedInsurance = toNum(input.fixed_insurance);
  const fixedOther = toNum(input.fixed_other);
  const rawFixedExpenses = toNum(input.fixed_expenses);

  const fixedBreakdownSum =
    (fixedHousing || 0) +
    (fixedUtilities || 0) +
    (fixedInsurance || 0) +
    (fixedOther || 0);

  const fixedExpenses =
    rawFixedExpenses !== null
      ? rawFixedExpenses
      : fixedBreakdownSum > 0
      ? fixedBreakdownSum
      : null;

  const varFood = toNum(input.var_food);
  const varTransport = toNum(input.var_transport);
  const varFamily = toNum(input.var_family);
  const varLifestyle = toNum(input.var_lifestyle);
  const rawVariableExpenses = toNum(input.variable_expenses);

  const varBreakdownSum =
    (varFood || 0) +
    (varTransport || 0) +
    (varFamily || 0) +
    (varLifestyle || 0);

  const variableExpenses =
    rawVariableExpenses !== null
      ? rawVariableExpenses
      : varBreakdownSum > 0
      ? varBreakdownSum
      : null;

  if (!householdName) {
    throw new Error("יש להזין שם משק בית");
  }

  if (
    combinedIncome === null ||
    fixedExpenses === null ||
    variableExpenses === null
  ) {
    throw new Error(
      "יש להזין הכנסה חודשית נטו, הוצאות קבועות והוצאות משתנות"
    );
  }

  if (combinedIncome < 0 || fixedExpenses < 0 || variableExpenses < 0) {
    throw new Error("ערכי הכנסות והוצאות חייבים להיות מספרים חיוביים או אפס");
  }

  const totalExpenses = fixedExpenses + variableExpenses;
  const monthlyCashflow = combinedIncome - totalExpenses;

  const liquidCash = Math.max(0, toNum(input.liquid_cash) ?? 0);
  const basicExpenses = Math.max(
    0,
    toNum(input.basic_expenses) ?? totalExpenses
  );
  const protectionMonths = Math.max(
    1,
    Math.min(36, Math.round(toNum(input.protection_months) ?? 4))
  );
  const targetEmergencyFund = basicExpenses * protectionMonths;

  const currentFund = Math.max(0, toNum(input.current_fund) ?? liquidCash);
  const defaultDeposit = monthlyCashflow > 0 ? monthlyCashflow : 0;
  const monthlyDeposit = Math.max(
    0,
    toNum(input.monthly_deposit) ?? defaultDeposit
  );

  const savingsGoalPct =
    combinedIncome > 0
      ? Number((monthlyDeposit / combinedIncome).toFixed(4))
      : 0;

  const emergencyGap = Math.max(0, targetEmergencyFund - currentFund);
  const quickTenPctVariableSaving = Math.round(variableExpenses * 0.1);
  const projectedAnnualSavings = (monthlyDeposit + quickTenPctVariableSaving) * 12;

  const orderId = sanitizeIdPart(
    input.id || input.orderId || input.order_id || ""
  );
  const filePrefix = plan === "basic" ? "neto_basic" : "neto_pro";
  const fileName = `${filePrefix}_${orderId}.xlsx`;

  fs.mkdirSync(PRIVATE_DIR, { recursive: true });
  const outPath = path.join(PRIVATE_DIR, fileName);

  const clientData = {
    household_name: householdName,
    active_period: activePeriod,
    plan,
    net_income: combinedIncome,
    income_1: incomePrimary ?? combinedIncome,
    income_2: incomeSecondary ?? 0,
    fixed_expenses: fixedExpenses,
    fixed_breakdown: {
      housing: fixedHousing ?? fixedExpenses,
      utilities: fixedUtilities ?? 0,
      insurance: fixedInsurance ?? 0,
      other: fixedOther ?? 0,
    },
    variable_expenses: variableExpenses,
    variable_breakdown: {
      food: varFood ?? variableExpenses,
      transport: varTransport ?? 0,
      family: varFamily ?? 0,
      lifestyle: varLifestyle ?? 0,
    },
    total_expenses: totalExpenses,
    monthly_cashflow: monthlyCashflow,
    liquid_cash: liquidCash,
    basic_expenses: basicExpenses,
    protection_months: protectionMonths,
    target_emergency_fund: targetEmergencyFund,
    current_fund: currentFund,
    emergency_gap: emergencyGap,
    monthly_deposit: monthlyDeposit,
    savings_goal_pct: savingsGoalPct,
    quick_10pct_variable_saving: quickTenPctVariableSaving,
    projected_annual_savings: projectedAnnualSavings,
  };

  await generateWorkbookFile({
    outPath,
    plan,
    clientData,
  });

  return {
    fileName,
    outPath,
    plan,
    clientData,
  };
}

module.exports = {
  createClientWorkbook,
  normalizePlan,
};
