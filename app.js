// Import the express module
import express, { urlencoded } from 'express';
// Import the mysql2 module
// Mysql2 allows Node.js to communicate with a MYSQL database
import mysql2 from 'mysql2';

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

// Define a default route ("/")
app.get('/', (req, res) => {
    res.render('home');
});

// Create a route to admin page
// Send database data to page
app.get('/admin', async(req, res) => {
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
    res.render('contact');
});

// Create a route to portfolio page
app.get('/portfolio', (req, res) => {
    res.render('portfolio');
});

app.post('/confirm', async(req, res) => {
    try {
        const guest = req.body;
        guest['timestamp'] = new Date();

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

// Start the server on the designated port
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});