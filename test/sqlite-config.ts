import { Sequelize, DataTypes } from "sequelize";
import { Umzug, SequelizeStorage } from "umzug";

export const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: ":memory:",
  logging: false,
});

const umzug = new Umzug({
  migrations: {
    glob: ["../src/db/migrations/*.{js,ts}", { cwd: __dirname }],
    resolve: ({ name, path, context }) => {
      // Adjust the migration parameters to include DataTypes
      const migration = require(path!);
      return {
        name,
        up: async () => migration.up(context, DataTypes),
        down: async () => migration.down(context, DataTypes),
      };
    },
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: undefined,
});

// Helper function to sync database before tests
export async function setupTestDb(): Promise<Sequelize> {
  try {
    await sequelize.authenticate();

    // List pending migrations
    const pending = await umzug.pending();
    console.log("Pending migrations:", pending.length);

    // Run migrations
    await umzug.up();

    // List executed migrations
    const executed = await umzug.executed();
    console.log("Executed migrations:", executed.length);
    
    return sequelize
  } catch (error) {
    console.error("Test database setup failed:", error);
    throw error;
  }
}

// Helper function to close connection after tests
export async function closeTestDb(): Promise<void> {
  try {
    await sequelize.close();
  } catch (error) {
    console.error("Failed to close test database:", error);
    throw error;
  }
}
