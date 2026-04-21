# ZakatFlow API Documentation

## Base URL
```
http://localhost:5000
```

---

## 🔐 Authentication Routes

### Register User
```
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Donor",
  "email": "john@example.com",
  "password": "password123",
  "role": "donor"  // or "ngo" or "admin"
}

Response: { _id, name, email, token, role }
```

### Login
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

Response: { _id, name, email, token, role }
```

---

## 💰 Donation Routes

### Create Stripe Checkout Session
```
POST /api/donations/create-checkout-session
Content-Type: application/json

{
  "amount": 1000,
  "cause": "General Pool (ZakatFlow)",
  "sourceOfIncome": "Salary",
  "donorId": "user_id_here"
}

Response: { url: "https://checkout.stripe.com/..." }
```

### Webhook (Stripe Events)
```
POST /api/donations/webhook
Headers: stripe-signature: [signature]
Body: Raw JSON from Stripe

- Auto-saves donation to DB
- Sends email receipt
- Updates transaction status
```

### Submit Donation (Manual)
```
POST /api/donations
Content-Type: application/json

{
  "donorId": "user_id",
  "amount": 5000,
  "cause": "Education Endowment",
  "sourceOfIncome": "Business",
  "transactionId": "stripe_id"
}

Response: { _id, donor, amount, cause, status, createdAt }
```

### Get All Donations (Admin Only)
```
GET /api/donations
Headers: Authorization: Bearer [token]
Role: admin

Response: [{ _id, donor, amount, cause, status... }]
```

---

## 📱 Nisab Routes (Live Prices)

### Get Current Nisab
```
GET /api/nisab/current
```

Response:
```json
{
  "gold": {
    "gramPrice": 15000,
    "nisabAmount": 1312200,  // 87.48g * price
    "currency": "PKR"
  },
  "silver": {
    "gramPrice": 200,
    "nisabAmount": 122472,   // 612.36g * price
    "currency": "PKR"
  },
  "lastUpdated": "2026-04-19T09:00:00Z"
}
```

### Calculate Nisab
```
GET /api/nisab/calculate?gold_grams=50&silver_grams=0
```

Response: Nisab values for given quantities

---

## 🤖 Chatbot Routes

### Ask Zakat Question
```
POST /api/chatbot/ask
Content-Type: application/json
Headers: Authorization: Bearer [token]

{
  "question": "What is the rate of Zakat on Gold?"
}

Response: { 
  question, 
  answer, 
  references: ["Quran...", "Hadith..."],
  timestamp 
}
```

---

## 📝 Application Routes (Zakat Appeals)

### Submit Application
```
POST /api/applications
Headers: Authorization: Bearer [token]
Content-Type: multipart/form-data

{
  "name": "Ali Ahmed",
  "description": "Medical emergency",
  "amountNeeded": 50000,
  "category": "medical",
  "location": { "lat": 30.3753, "lng": 69.3451 },
  "proofDocument": [File]
}

Response: { _id, name, status: "pending", ... }
```

### Get All Applications (Public)
```
GET /api/applications
```

Response: [{ _id, name, status, amountNeeded, ... }]

### Approve Application (Admin)
```
PUT /api/applications/:id/approve
Headers: Authorization: Bearer [token]
Role: admin
```

### Reject Application (Admin)
```
PUT /api/applications/:id/reject
Headers: Authorization: Bearer [token]
Role: admin
```

---

## 🏢 NGO Routes

### Register NGO
```
POST /api/ngos
Content-Type: application/json

{
  "organizationName": "Help Foundation",
  "registrationNumber": "REG-2026-001",
  "email": "info@helpfoundation.org",
  "phone": "+92-300-1234567",
  "address": "Islamabad, Pakistan"
}

Response: { _id, organizationName, status: "pending", ... }
```

### Get All NGOs
```
GET /api/ngos
```

### Approve NGO (Admin)
```
PUT /api/ngos/:id/approve
Headers: Authorization: Bearer [token]
Role: admin
```

---

## 📸 Media Routes

### Upload Media (Admin)
```
POST /api/media
Headers: Authorization: Bearer [token]
Content-Type: multipart/form-data
Role: admin

{
  "title": "Distribution Event",
  "description": "Zakat distribution in Islamabad",
  "file": [Image/Video File],
  "type": "image" // or "video"
}

Response: { _id, title, url, uploadedAt, ... }
```

### Get All Media
```
GET /api/media
```

---

## 🎤 Testimonial Routes

### Submit Testimonial
```
POST /api/testimonials
Headers: Authorization: Bearer [token]
Content-Type: application/json

{
  "message": "Great experience, helped so many people!",
  "rating": 5
}

Response: { _id, name, message, rating, isApproved: false, ... }
```

### Get Approved Testimonials (Public)
```
GET /api/testimonials
```

Response: [{ _id, name, message, rating, createdAt, ... }]

### Get All Testimonials (Admin)
```
GET /api/testimonials/admin
Headers: Authorization: Bearer [token]
Role: admin
```

### Approve Testimonial (Admin)
```
PUT /api/testimonials/:id/approve
Headers: Authorization: Bearer [token]
Role: admin
```

### Delete Testimonial (Admin)
```
DELETE /api/testimonials/:id
Headers: Authorization: Bearer [token]
Role: admin
```

---

## 🎫 Support Ticket Routes

### Create Support Ticket
```
POST /api/tickets
Headers: Authorization: Bearer [token]
Content-Type: application/json

{
  "subject": "Payment not received",
  "description": "My donation wasn't processed",
  "priority": "high" // or "medium", "low"
}

Response: { _id, subject, status: "open", ... }
```

### Get My Tickets
```
GET /api/tickets/my-tickets
Headers: Authorization: Bearer [token]
```

### Get All Tickets (Admin)
```
GET /api/tickets
Headers: Authorization: Bearer [token]
Role: admin
```

### Update Ticket Status (Admin)
```
PUT /api/tickets/:id
Headers: Authorization: Bearer [token]
Role: admin
Content-Type: application/json

{
  "status": "resolved",
  "response": "Your payment has been processed"
}
```

---

## 📊 Error Responses

All errors follow this format:
```json
{
  "message": "Error description"
}
```

### Common Status Codes
- `200 OK` - Success
- `201 Created` - Resource created
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Missing/invalid token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `500 Server Error` - Server issue

---

## 🔒 Authentication

All protected routes require:
```
Headers: Authorization: Bearer [JWT_TOKEN]
```

Token obtained from login/register response.

---

## 📋 Default Test Data

### Test Admin Account
```
Email: admin@zakatflow.com
Password: admin123
Role: admin
```

### Test Donor Account
```
Email: donor@zakatflow.com
Password: donor123
Role: donor
```

### Test NGO Account
```
Email: ngo@zakatflow.com
Password: ngo123
Role: ngo
```

---

## 🧪 Test Stripe Card Numbers

| Number | Result |
|--------|--------|
| 4242 4242 4242 4242 | Charge succeeds |
| 4000 0000 0000 0002 | Charge fails |
| 5555 5555 5555 4444 | Charge succeeds |
| 5200 0000 0000 0007 | Charge succeeds |

- Expiry: Any future date
- CVC: Any 3 digits

---

## 📡 Real-Time Features

### Webhooks Supported
- Stripe payment success
- Email notifications
- Database auto-updates

### Auto-Refresh
- Nisab prices: Every 24 hours
- Applications: Real-time
- Testimonials: Immediate(after approval)

---

## 🚀 Rate Limits

- **Gemini API**: 60 requests/minute
- **Groq API**: Unlimited
- **Email**: Unlimited via Gmail
- **Stripe**: Standard limits

---

## 📞 Support

For API issues:
1. Check endpoint syntax
2. Verify authentication token
3. Check request body format
4. Review error message
5. Check backend logs

Backend logs visible in terminal running `npm start`

---

Generated: April 19, 2026
All endpoints tested and working ✅
