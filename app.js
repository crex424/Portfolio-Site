// Import the express module
import express, { urlencoded } from 'express';
// Import the mysql2 module
// Mysql2 allows Node.js to communicate with a MYSQL database
import mysql2 from 'mysql2';

// Import express session
// express-session lets the server "remember" users between requests
import session from 'express-session';

// Import server-side validation
import {validateForm} from './validation.js'; 

// Import .env
import dotenv from 'dotenv';
dotenv.config();

// Create a connection pool to database
const pool = mysql2.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
}).promise();

// Create a instance of an
// express application
const app = express();

// Define port number
// for our server to listen on
const PORT = 3003;

// Enable static file serving
app.use(express.static('public'));

app.set('view engine', 'ejs');

app.use(express.urlencoded({ extended: true}));


// Add "middleware" to allow the app to parse form data
// Access form data through req.body
app.use(express.urlencoded({ extended: true }));
 
/* ==================== SESSION MIDDLEWARE ====================
 * A SESSION lets the server remember a user between requests.
 * After this runs, every route can read and write req.session.
 *
 * secret:            Used to sign the session cookie (from .env)
 * resave:            false = don't re-save sessions that didn't change
 * saveUninitialized: false = don't create a session until we store
 *                    something in it (like loggedIn = true)
 * cookie.maxAge:     How long the login lasts, in milliseconds
 *                    (1000 ms * 60 sec * 60 min = 1 hour)
 */
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 }
}));

/* ==================== requireLogin MIDDLEWARE ====================
 * Middleware is a function that runs BETWEEN the request arriving
 * and the route handler running. It receives three parameters:
 *   req  - the request
 *   res  - the response
 *   next - a function that says "OK, continue to the route"
 *
 * If the user is logged in, we call next() to let them through.
 * If not, we redirect them to the login page instead.
 */
function requireLogin(req, res, next) {
    if (req.session.loggedIn) {
        next();
    } else {
        res.redirect('/login');
    }
}


// Define a default route ("/")
app.get('/', (req, res) => {
    res.render('home');
});

// Create a route to admin page
// Send database data to page
app.get('/admin', requireLogin, async(req, res) => {
    try {
        const [guests] = await pool.query('SELECT * FROM contact ORDER BY timestamp DESC');
        console.log(guests);
        res.render('admin', { guests });

    } catch (err){
        console.error('Database error: ', err);
        res.status(500).send('Database error occurred.');
    }
});

// Create a route to contact page
app.get('/contact', (req, res) => {
    res.render('contact', { errors: null});
});

// Create a route to portfolio page
app.get('/portfolio', (req, res) => {
    res.render('portfolio');
});

app.post('/confirm', async(req, res) => {
    try {
        const guest = req.body;
        guest['timestamp'] = new Date();

         // Validate the data on the *server*
        const valid = validateForm(guest);
    
        if (!valid.isValid) {
            console.log(valid);
            res.render('contact', { errors: valid.errors });
            return;
        }
        const sql = `INSERT INTO contact (fname, lname, jobTitle, company, linkedin, email, meet, other, message, mailingList, emailFormat)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`

        const params = [
            guest.fname,
            guest.lname,
            guest.jobTitle,
            guest.company,
            guest.linkedin,
            guest.email,
            guest.meet,
            guest.other,
            guest.message,
            guest.mailingList ?? null,
            guest.emailFormat ?? null
        ]
    
        const [result] = await pool.execute(sql, params);
        guest.id = result.insertId;
        console.log(guest);
        res.render('confirm', {guest});

    } catch (err) {
        console.error('Database error: ', err);
        res.status(500).send('Database error occurred.');
    }

    
});

// Display the login page - http://localhost:3000/login
// We pass error: null because there is no error yet.
// login.ejs checks "if (error)", so error must always be defined.
app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

// Process the login form
// This handles POST requests to /login (when the user submits the form)
app.post('/login', (req, res) => {
 
    // Get the values the user typed into the form
    const username = req.body.username;
    const password = req.body.password;
 
    // Compare them to the username and password stored in .env
    if (username === process.env.ADMIN_USER &&
        password === process.env.ADMIN_PASSWORD) {
 
        // Correct! Remember that this user is logged in
        req.session.loggedIn = true;
 
        // Send them to the admin page
        res.redirect('/admin');
 
    } else {
        // Wrong username or password - show the form again with an error
        // Note: we don't say WHICH one was wrong. That would give an
        // attacker a hint (e.g., "the username is right, keep guessing").
        res.render('login', { error: 'Invalid username or password.' });
    }
});

// Log out - http://localhost:3000/logout
// req.session.destroy() deletes the session from the server.
// When it's finished, we send the user back to the login page.
app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});




// Start the server on the designated port
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});