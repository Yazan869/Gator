import { 
  handlerLogin, 
  handlerRegister, 
  handlerReset, 
  handlerUsers, 
  handlerAddFeed,
  handlerListFeeds,
  handlerFollow,
  handlerFollowing,
  handlerUnfollow,
  handlerAgg,
  handlerBrowse,
  middlewareLoggedIn,
  registerCommand, 
  runCommand, 
  type CommandsRegistry 
} from "./commands.js";

async function main() {
  const registry: CommandsRegistry = { handlers: {} };

  registerCommand(registry, "login", handlerLogin);
  registerCommand(registry, "register", handlerRegister);
  registerCommand(registry, "reset", handlerReset);
  registerCommand(registry, "users", handlerUsers);
  registerCommand(registry, "feeds", handlerListFeeds);
  
  registerCommand(registry, "agg", handlerAgg);

  registerCommand(registry, "addfeed", middlewareLoggedIn(handlerAddFeed));
  registerCommand(registry, "follow", middlewareLoggedIn(handlerFollow));
  registerCommand(registry, "following", middlewareLoggedIn(handlerFollowing));
  registerCommand(registry, "unfollow", middlewareLoggedIn(handlerUnfollow));
  registerCommand(registry, "browse", middlewareLoggedIn(handlerBrowse));
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error("Error: Not enough arguments provided.");
    process.exit(1);
  }

  const cmdName = args[0] as string;
  const cmdArgs = args.slice(1);

  try {
    await runCommand(registry, cmdName, ...cmdArgs);
    process.exit(0);
  } catch (err) {
    if (err instanceof Error) {
      console.error(`Error: ${err.message}`);
    } else {
      console.error("An unexpected error occurred.");
    }
    process.exit(1);
  }
}

main();
