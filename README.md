# Hotel Food Ordering Website

## Purpose
A live food-ordering website used in production by one real restaurant, Hotel Rao Place. Customers order from home instead of waiting at the restaurant, and get free home delivery with Cash or UPI on delivery.

**Live site:** https://ordering-website-364c9.web.app/

## Numbers
- 1 real restaurant using it in production
- 105 dishes in 11 categories
- 20% discount on orders above Rs 300
- Free home delivery, no customer account needed

## Features
- Menu with search and category filters
- Cart (Your Tray) with quantity, subtotal and discount
- Checkout with name, phone and delivery address
- Admin panel with Firebase Google sign-in for managing menu and orders
- Responsive design for mobile and desktop
- Deployed on Firebase Hosting

## Tech stack
- React 19 + TypeScript + Vite
- React Router
- Firebase (Authentication, database and Hosting)
- qrcode.react

## Architecture
React frontend -> Firebase Authentication for admin -> Firebase database for menu/orders -> Firebase Hosting for deployment.

## Setup instructions
```bash
npm install
npm run dev
```
Open the local address Vite prints. You need your own Firebase project configuration for admin, database and hosting features.

## Screenshots
See the live site for the current menu, tray and checkout screens.

## Problems solved
- Menu loading and category filtering for 105 dishes
- Cart total and automatic 20% discount above Rs 300
- Simple checkout without forcing customer login

## Author
Yash Bhardwaj - Frontend Developer (React, TypeScript)
LinkedIn: https://www.linkedin.com/in/yash-bhardwaj-123646259
GitHub: https://github.com/yashbhardwaj-tech
