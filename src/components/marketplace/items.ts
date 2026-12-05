export type MarketplaceItem = {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  listedAt: string;
  categoryId: string;
  image: string;
  imageAlt: string;
};

export type MarketplaceSeller = {
  name: string;
  memberSince: string;
  responseTime: string;
};

export const sampleMarketplaceSeller: MarketplaceSeller = {
  name: "Sample seller",
  memberSince: "2022",
  responseTime: "Usually replies within a day",
};

const mockMarketplaceItems: MarketplaceItem[] = [
  {
    id: "film-camera",
    title: "Vintage film camera",
    description:
      "Classic 35mm film camera in good working condition. Includes its lens, strap, and protective case.",
    price: 120,
    location: "Brooklyn, NY",
    listedAt: "2 hours ago",
    categoryId: "electronics",
    image:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Vintage camera on a neutral background",
  },
  {
    id: "lounge-chair",
    title: "Mid-century lounge chair",
    description:
      "Comfortable mid-century lounge chair with a sturdy frame. Gently used and ready for a new home.",
    price: 240,
    location: "Queens, NY",
    listedAt: "1 day ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Comfortable modern chair in a living room",
  },
  {
    id: "city-bicycle",
    title: "City commuter bicycle",
    description:
      "Reliable city bicycle with a comfortable upright ride, working lights, and recently tuned brakes.",
    price: 180,
    location: "Brooklyn, NY",
    listedAt: "4 hours ago",
    categoryId: "vehicles",
    image:
      "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Bicycle ready for a city ride",
  },
  {
    id: "canvas-sneakers",
    title: "Classic canvas sneakers",
    description:
      "Classic canvas sneakers in bright red. Lightly worn, clean, and ready for everyday use.",
    price: 35,
    location: "Jersey City, NJ",
    listedAt: "5 hours ago",
    categoryId: "apparel",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Bright red sneaker",
  },
  {
    id: "monstera-plant",
    title: "Monstera deliciosa",
    description:
      "Healthy monstera with several established leaves. A bright spot and occasional watering will keep it happy.",
    price: 25,
    location: "Brooklyn, NY",
    listedAt: "3 hours ago",
    categoryId: "garden",
    image:
      "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Potted green plant",
  },
  {
    id: "acoustic-guitar",
    title: "Acoustic guitar",
    description:
      "Warm-sounding acoustic guitar in good condition. Includes a soft gig bag and a spare set of strings.",
    price: 150,
    location: "Queens, NY",
    listedAt: "1 day ago",
    categoryId: "musical-instruments",
    image:
      "https://images.unsplash.com/photo-1525201548942-d8732f6617a0?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Acoustic guitar leaning against a wall",
  },
  {
    id: "table-lamp",
    title: "Ceramic table lamp",
    description:
      "Hand-finished ceramic table lamp with a neutral shade. Works well as a bedside or reading light.",
    price: 40,
    location: "Brooklyn, NY",
    listedAt: "6 hours ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Warm table lamp on a side table",
  },
  {
    id: "classic-watch",
    title: "Minimal stainless steel watch",
    description:
      "Minimal stainless steel watch with a clean white dial and adjustable band. Keeps time reliably.",
    price: 80,
    location: "Hoboken, NJ",
    listedAt: "2 days ago",
    categoryId: "apparel",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Minimal watch with a white face",
  },
  {
    id: "espresso-maker",
    title: "Compact espresso maker",
    description:
      "Compact espresso maker for a small kitchen or coffee corner. Cleaned and ready to use.",
    price: 90,
    location: "Jersey City, NJ",
    listedAt: "1 day ago",
    categoryId: "electronics",
    image:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Fresh coffee on a table",
  },
  {
    id: "bookshelf",
    title: "Solid wood bookshelf",
    description:
      "Solid wood bookshelf with roomy shelves and a warm finish. Structurally sound with light signs of use.",
    price: 65,
    location: "Queens, NY",
    listedAt: "3 days ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Books arranged on a tall bookshelf",
  },
  {
    id: "skateboard",
    title: "Classic street skateboard",
    description:
      "Street skateboard with a sturdy deck and smooth-rolling wheels. Great for commuting or cruising.",
    price: 45,
    location: "Brooklyn, NY",
    listedAt: "12 hours ago",
    categoryId: "toys-games",
    image:
      "https://images.unsplash.com/photo-1520045892732-304bc3ac5d8e?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Skateboard on a city street",
  },
  {
    id: "rental-studio",
    title: "Sunny studio apartment",
    description:
      "Bright furnished studio with an open layout, convenient transit access, and flexible viewing times.",
    price: 1850,
    location: "Brooklyn, NY",
    listedAt: "1 day ago",
    categoryId: "property-rentals",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Bright, furnished apartment interior",
  },
  {
    id: "coffee-table",
    title: "Round oak coffee table",
    description:
      "Round oak coffee table with a smooth finish and sturdy legs. Fits comfortably in a small living room.",
    price: 110,
    location: "Queens, NY",
    listedAt: "5 hours ago",
    categoryId: "home-goods",
    image:
      "https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Wooden coffee table in a living room",
  },
  {
    id: "free-writing-desk",
    title: "Writing desk - free pickup",
    description:
      "Simple writing desk in good condition. Free for pickup; please bring help to carry it.",
    price: 0,
    location: "Brooklyn, NY",
    listedAt: "30 minutes ago",
    categoryId: "free-stuff",
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Simple desk in a bright home office",
  },
  {
    id: "headphones",
    title: "Wireless over-ear headphones",
    description:
      "Wireless over-ear headphones with comfortable ear cups and clear sound. Includes a charging cable.",
    price: 55,
    location: "Hoboken, NJ",
    listedAt: "8 hours ago",
    categoryId: "entertainment",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Over-ear headphones",
  },
];

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function getMarketplaceItems(categoryId: string): MarketplaceItem[] {
  if (categoryId === "all") {
    return [...mockMarketplaceItems];
  }

  return mockMarketplaceItems.filter((item) => item.categoryId === categoryId);
}

export function getMarketplaceItemById(
  itemId: string,
): MarketplaceItem | undefined {
  return mockMarketplaceItems.find((item) => item.id === itemId);
}

export function formatMarketplacePrice(price: number): string {
  return price === 0 ? "Free" : priceFormatter.format(price);
}
