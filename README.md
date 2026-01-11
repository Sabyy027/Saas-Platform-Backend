# Backend Setup - AI SaaS Platform

## 📋 Overview
This is the backend server for the AI SaaS Platform built with Node.js, Express, and PostgreSQL (Neon).

## 🛠️ Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** Neon (Serverless PostgreSQL)
- **Database Driver:** pg (node-postgres)
- **Authentication:** Clerk
- **AI Services:** Gemini API, ClipDrop, Cloudinary

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Neon account with a database created
- Clerk account for authentication

## 📁 Project Structure

```
backend/
├── config/
│   └── database.js          # Database connection and pool configuration
├── models/
│   └── userModel.js         # User database operations
├── controllers/
│   └── userController.js    # User route handlers (to be created)
├── routes/
│   └── userRoutes.js        # User API routes (to be created)
├── middleware/
│   └── auth.js              # Clerk authentication middleware (to be created)
├── utils/
│   └── errors.js            # Error handling utilities (to be created)
├── .env.example             # Environment variables template
├── .env                     # Your actual environment variables (git-ignored)
├── server.js                # Express server setup (to be created)
└── package.json             # Dependencies and scripts
```

## 🔧 Required npm Packages

Install these dependencies:

```bash
npm install express pg dotenv cors helmet express-rate-limit
npm install -D nodemon
```

### Package Descriptions:
- **express:** Web framework
- **pg:** PostgreSQL client for Node.js
- **dotenv:** Load environment variables
- **cors:** Enable CORS for frontend communication
- **helmet:** Security middleware
- **express-rate-limit:** Rate limiting for API protection
- **nodemon:** Auto-restart server during development (dev dependency)

## 📝 Database Operations

### User Model Functions

The `userModel.js` provides the following functions:

#### Create & Read
- `createUser(userData)` - Create a new user
- `getUserByClerkId(clerkId)` - Get user by Clerk ID
- `getUserByEmail(email)` - Get user by email
- `getAllUsers(limit, offset)` - Get all users (paginated)
- `getUserCount()` - Get total user count

#### Update
- `updateUser(clerkId, updates)` - Update user profile

#### Delete
- `deleteUser(clerkId)` - Delete a user

#### Credit Management
- `getUserCredits(clerkId)` - Get user's credit balance
- `deductCredits(clerkId, amount)` - Deduct credits (with transaction)
- `addCredits(clerkId, amount)` - Add credits
- `hasEnoughCredits(clerkId, amount)` - Check if user has enough credits

### Example Usage

```javascript
import { createUser, deductCredits, getUserCredits } from './models/userModel.js';

// Create a new user
const newUser = await createUser({
  clerkId: 'user_2abc123',
  email: 'user@example.com',
  firstName: 'John',
  lastName: 'Doe',
  photoUrl: 'https://example.com/photo.jpg'
});

// Check credits before AI operation
const hasCredits = await hasEnoughCredits('user_2abc123', 3);

if (hasCredits) {
  // Deduct credits for image generation
  await deductCredits('user_2abc123', 3);
  
  // Perform AI operation...
}

// Get current balance
const balance = await getUserCredits('user_2abc123');
console.log(`Remaining credits: ${balance}`);
```

## 🔐 Environment Variables

Create a `.env` file based on `.env.example`:

### Required Variables:
1. **DATABASE_URL** - From Neon Dashboard
2. **CLERK_SECRET_KEY** - From Clerk Dashboard
3. **CLERK_WEBHOOK_SECRET** - For Clerk webhooks
4. **GEMINI_API_KEY** - From Google AI Studio
5. **CLIPDROP_API_KEY** - From ClipDrop
6. **CLOUDINARY_*** - From Cloudinary Dashboard

## 🧪 Testing

### Test Database Connection
```bash
# Create a test script
node -e "import('./config/database.js').then(db => db.testConnection())"
```

### Test User Operations
```bash
# Create a test file to verify CRUD operations
node test/userModel.test.js
```

## 🔒 Security Best Practices

1. **Never commit `.env` file** - It's in `.gitignore`
2. **Use parameterized queries** - Already implemented in models
3. **Validate input** - Implement validation middleware
4. **Rate limiting** - Protect against abuse
5. **CORS configuration** - Only allow your frontend domain
6. **Helmet middleware** - Security headers
7. **Error handling** - Don't expose sensitive info in errors

## 📚 Next Steps

1. **Create Express server** (`server.js`)
2. **Set up routes** for users, AI features
3. **Implement Clerk webhooks** for user sync
4. **Create controllers** for business logic
5. **Add middleware** for authentication and validation
6. **Implement AI service integrations**
7. **Add logging** for monitoring
8. **Set up error handling** middleware

## 🐛 Troubleshooting

### Database Connection Issues
- Verify `DATABASE_URL` is correct
- Check Neon project is active
- Ensure SSL is enabled in connection string

### Import/Export Errors
- Make sure `package.json` has `"type": "module"`
- Use `.js` extensions in imports

### Port Already in Use
```bash
# Find and kill process on port 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

## 📖 Resources

- [Express.js Documentation](https://expressjs.com/)
- [node-postgres Documentation](https://node-postgres.com/)
- [Neon Documentation](https://neon.tech/docs)
- [Clerk Node.js SDK](https://clerk.com/docs/references/nodejs/overview)

---

**Version:** 1.0  
**Last Updated:** 2026-01-01
