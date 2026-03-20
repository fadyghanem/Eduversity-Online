# 🎓 Eduversity Online

A full-featured online learning platform where instructors can create and sell courses, and students can enroll, learn, and interact — inspired by platforms like Udemy and Skillshare.

---

## 🚀 Overview

Eduversity Online is a web application that enables:

- 👨‍🏫 **Lecturers** to create and publish courses
- 🎓 **Students** to browse, enroll, and learn from courses
- 💰 Course purchasing and enrollment system
- 📚 Structured learning experience with multiple users

---

## 🛠️ Tech Stack

- **Backend:** Node.js, Express.js  
- **Database:** MongoDB  
- **Frontend:** EJS (Server-side rendering)  
- **Authentication:** Sessions / Cookies (if applicable)  
- **Other:** REST APIs, MVC architecture  

---

## ✨ Features

### 👤 User Roles
- Student account
- Lecturer account

### 📖 Courses
- Create courses (Lecturers)
- View available courses
- Course details page

### 💳 Enrollment / Purchase
- Students can enroll in courses
- Track enrolled courses

### 🔐 Authentication
- User registration
- Login / logout system

---

## 📂 Project Structure
project-root/
│
├── models/ # Database schemas (MongoDB)
├── routes/ # API & route handling
├── controllers/ # Business logic
├── views/ # EJS templates
├── public/ # Static files (CSS, JS)
├── app.js # Main server file
└── package.json


---

## ⚙️ Installation & Run Locally

### 1. Clone the repo

git clone https://github.com/fadyghanem/Eduversity-Online.git

cd Eduversity-Online


### 2. Install dependencies

npm install


### 3. Setup environment variables

Create a `.env` file:

MONGO_URI=your_mongodb_connection_string
PORT=3000


### 4. Run the server

npm start


or


nodemon server.js


---

## 🌐 Deployment

This project can be deployed using platforms like:

- Render
- Railway
- Vercel (frontend only if separated)

Make sure to:

- Use **MongoDB Atlas** for database
- Set environment variables in hosting platform

---

## 📌 Future Improvements

- Payment integration (Stripe / PayPal)
- Course videos & media upload
- Ratings & reviews system
- Admin dashboard
- Full frontend with Angular / React

---

## 🧠 What I Learned

- Building full backend systems with Node.js & Express
- Designing RESTful APIs
- Working with MongoDB and data models
- Implementing authentication systems
- Structuring scalable web applications

---

## 👤 Author

**Fady Ghanem**

- GitHub: https://github.com/fadyghanem

---

## ⭐ Notes

This project was built as part of my learning journey in full-stack development.












