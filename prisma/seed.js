/* eslint-disable @typescript-eslint/no-require-imports */
function loadSeedModule() {
  try {
    require("ts-node/register");
    return require("./seed.ts");
  } catch {
    try {
      require("tsx/cjs");
      return require("./seed.ts");
    } catch {
      return require("./seed");
    }
  }
}

async function run() {
  const seedModule = loadSeedModule();
  const seedFn = seedModule.seed || seedModule.default;

  if (typeof seedFn !== "function") {
    throw new Error("Could not find exported seed function in ./seed");
  }

  await seedFn();
}

run()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("Failed to run seed:", error);
    process.exit(1);
  });
