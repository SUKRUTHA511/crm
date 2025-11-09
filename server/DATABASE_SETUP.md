# PostgreSQL Database Setup Guide

## Prerequisites
1. PostgreSQL installed and running on your system
2. Access to PostgreSQL with a user that can create databases

## Setup Steps

### 1. Update Environment Variables
Edit the `.env` file in the server directory with your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password
DB_NAME=crm
DB_PORT=5432
```

### 2. Create Database
Connect to PostgreSQL and create the database:

```sql
CREATE DATABASE crm;
```

### 3. Setup Tables
Run the setup script to create all required tables:

```bash
# Option 1: Using psql command line
psql -U your_username -d crm -f setup-database.sql

# Option 2: Copy and paste the SQL from setup-database.sql into your PostgreSQL client
```

### 4. Test Connection
Run the connection test:

```bash
node test-db.js
```

### 5. Start the Server
```bash
npm start
```

## Common Issues

### Authentication Failed
- Check your PostgreSQL username and password
- Ensure the user has access to the database
- Update the `.env` file with correct credentials

### Database Does Not Exist
- Create the database first: `CREATE DATABASE crm;`
- Ensure you're connecting to the correct database name

### Connection Refused
- Check if PostgreSQL service is running
- Verify the host and port settings
- Check firewall settings

## Default Admin Account
- Email: admin@example.com
- Password: admin123

## Database Tables Created
- users (approved users)
- pending_users (signup requests)
- companies
- contacts
- leads
- activities
- reminders
- notifications
- reports
- compliances
- analytics