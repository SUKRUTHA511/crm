# CRM Project

A full-stack Customer Relationship Management (CRM) system built with React and Node.js.

## Features

- **Lead Management**: Upload, divide, and track leads through pipeline stages
- **User Authentication**: Admin and user roles with signup approval system
- **Dashboard**: Analytics and KPI tracking
- **File Upload**: Support for CSV and Excel lead imports
- **Drag & Drop Pipeline**: Visual lead status management
- **ESG Reporting**: Environmental, Social, and Governance compliance tracking
- **Notifications**: Real-time alerts and reminders
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

### Frontend
- React 18
- React Router DOM
- Axios for API calls
- Chart.js for analytics
- Tailwind CSS for styling
- React Beautiful DND for drag & drop
- XLSX for Excel file processing

### Backend
- Node.js with Express
- PostgreSQL database
- Multer for file uploads
- PDF parsing capabilities
- bcryptjs for password hashing
- CORS enabled

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL database
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Sukrutha19/crm.git
cd crm
```

2. Install server dependencies:
```bash
cd server
npm install
```

3. Install client dependencies:
```bash
cd ../client
npm install
```

4. Set up environment variables:
Create a `.env` file in the server directory:
```
DB_HOST=localhost
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=crm
DB_PORT=5432
PORT=5000
NODE_ENV=development
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123
```

5. Set up the database:
Run the SQL script in `server/setup-database.sql` to create tables and sample data.

### Running the Application

1. Start the backend server:
```bash
cd server
npm start
```

2. Start the frontend development server:
```bash
cd client
npm start
```

The application will be available at `http://localhost:3000`

## Default Login Credentials

- **Admin**: admin@example.com / admin123
- **User**: user@example.com / password123

## API Endpoints

- `GET /api/leads` - Get all leads
- `POST /api/leads` - Create new lead
- `PUT /api/leads/bulk-update` - Bulk update leads
- `GET /api/users` - Get all users
- `POST /api/login` - User login
- `POST /api/signup` - User signup (requires admin approval)
- `GET /api/analytics` - Get analytics data
- `POST /api/upload` - Upload files

## Project Structure

```
crm-project/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   └── services/       # API services
├── server/                 # Node.js backend
│   ├── index.js           # Main server file
│   ├── uploads/           # File upload directory
│   └── setup-database.sql # Database schema
└── README.md
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.