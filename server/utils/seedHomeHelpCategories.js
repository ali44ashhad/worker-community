import HomeHelpCategory from "../models/homeHelpCategory.model.js";

const DEFAULT_CATEGORIES = [
  "Driver",
  "Cook",
  "Maid",
  "Japa",
  "Nanny",
  "Elderly Care",
  "Cleaner",
  "Gardener",
  "Laundry",
];

export async function seedHomeHelpCategoriesIfMissing() {
  for (let index = 0; index < DEFAULT_CATEGORIES.length; index += 1) {
    const name = DEFAULT_CATEGORIES[index];
    await HomeHelpCategory.updateOne(
      { name },
      {
        $setOnInsert: {
          name,
          description: "",
          icon: "Home",
          sortOrder: index,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }
}
