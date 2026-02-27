import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CONFIG_FILE_NAME = ".gatorconfig.json";

export type Config = {
  dbUrl: string;
  currentUserName?: string;
};

export async function readConfig(): Promise<Config> {
  const filePath = getConfigFilePath();
  
  try {
    const fileContent = fs.readFileSync(filePath, "utf-8");
    const rawConfig = JSON.parse(fileContent);

    return {
      dbUrl: rawConfig.db_url,
      currentUserName: rawConfig.current_user_name,
    };
  } catch (error) {
    throw new Error(`Failed to read config at ${filePath}. Make sure the file exists and is valid JSON.`);
  }
}

export async function setUser(name: string): Promise<void> {
  const config = await readConfig();
  config.currentUserName = name;
  writeConfig(config);
}

function getConfigFilePath(): string {
  return path.join(os.homedir(), CONFIG_FILE_NAME);
}

function writeConfig(cfg: Config): void {
  const filePath = getConfigFilePath();

  const rawConfig = {
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName,
  };

  try {
    const jsonString = JSON.stringify(rawConfig, null, 2);
    fs.writeFileSync(filePath, jsonString);
  } catch (error) {
    throw new Error(`Failed to write config to ${filePath}.`);
  }
}
