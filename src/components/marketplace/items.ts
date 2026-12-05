const wholePriceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
});

export function formatMarketplacePrice(price: number): string {
  if (price === 0) {
    return "Free";
  }

  return Number.isInteger(price)
    ? wholePriceFormatter.format(price)
    : priceFormatter.format(price);
}

export function formatMarketplaceDate(date: string): string {
  return dateFormatter.format(new Date(date));
}
