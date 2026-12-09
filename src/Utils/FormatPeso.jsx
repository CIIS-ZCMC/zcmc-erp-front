export const formatPeso = (value) => {
  if (value === null || value === undefined || value === "") return "₱0.00";

  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
};

export const formatCompactPeso = (value) => {
  const num = Number(value || 0);
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  const tiers = [
    { threshold: 1e12, label: "Trillion" },
    { threshold: 1e9, label: "Billion" },
    { threshold: 1e6, label: "Million" },
    { threshold: 1e3, label: "Thousand" },
  ];

  for (const tier of tiers) {
    if (abs >= tier.threshold) {
      const scaled = (abs / tier.threshold).toFixed(2).replace(/\.?0+$/, "");
      return `${sign}₱${scaled} ${tier.label}`;
    }
  }

  return formatPeso(num);
};
