Gator
A professional RSS feed aggregator CLI built with TypeScript and PostgreSQL.
Prerequisites
Node.js v22.15.0
PostgreSQL v16+
Installation
Clone the repository.
Run npm install to get the dependencies.
Configure your environment.
Configuration
Create a file named .gatorconfig.json in your home directory (~/) with your database connection string:
code
JSON
{
  "db_url": "postgres://postgres:postgres@localhost:5432/gator?sslmode=disable"
}
How to use
Run the program using: npm run start <command> <args>
Available Commands:
register <name>: Create a new user and log in.
login <name>: Switch the current user.
addfeed <name> <url>: Add a new RSS feed.
feeds: List all feeds in the system.
follow <url>: Start following a specific feed.
following: View all feeds you are currently following.
unfollow <url>: Stop following a specific feed.
agg <duration>: Start the background aggregator service (e.g., agg 1m).
browse <limit>: View the latest posts from your followed feeds.
reset: Wipe all user and feed data from the database.
