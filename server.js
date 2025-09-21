const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());
// Serve static files from the 'uploads' directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MySQL Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '1234', // Your XAMPP MySQL password (often empty by default)
    database: 'personal_info_system'
});

db.connect((err) => {
    if (err) {
        console.error('Error connecting to the database:', err);
        return;
    }
    console.log('Connected to the MySQL database.');
});

// Multer storage configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); // The folder where files will be stored
    },
    filename: function (req, file, cb) {
        // Create a unique filename: fieldname-timestamp.extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// API Routes
// CREATE a new person (with file upload)
app.post('/api/persons', upload.single('profilePicture'), (req, res) => {
    const { id, firstName, lastName, email, phone, dateOfBirth, gender, nationality, maritalStatus, education, job, companyName, employmentStatus, nationalId, address } = req.body;
    
    // req.file contains information about the uploaded file
    const profilePictureUrl = req.file ? req.file.filename : null;

    const sql = 'INSERT INTO persons (id, firstName, lastName, email, phone, dateOfBirth, gender, nationality, maritalStatus, education, job, companyName, employmentStatus, nationalId, profilePictureUrl, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    const values = [id, firstName, lastName, email, phone, dateOfBirth, gender, nationality, maritalStatus, education, job, companyName, employmentStatus, nationalId, profilePictureUrl, address];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Failed to add person to the database', error: err });
        }
        res.status(201).json({ message: 'Person added successfully', personId: id });
    });
});


// READ all persons
app.get('/api/persons', (req, res) => {
    const sql = 'SELECT * FROM persons';
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Failed to fetch data', error: err });
        }
        res.status(200).json(results);
    });
});

// UPDATE a person (with optional file upload)
app.put('/api/persons/:id', upload.single('profilePicture'), (req, res) => {
    const { firstName, lastName, email, phone, dateOfBirth, gender, nationality, maritalStatus, education, job, companyName, employmentStatus, nationalId, address } = req.body;
    
    // Check if a new file was uploaded
    const profilePictureUrl = req.file ? req.file.filename : null;

    let sql;
    let values;

    if (profilePictureUrl) {
        // If a new picture is uploaded, update the profilePictureUrl column
        sql = `
            UPDATE persons 
            SET firstName = ?, lastName = ?, email = ?, phone = ?, dateOfBirth = ?, gender = ?, nationality = ?, maritalStatus = ?, education = ?, job = ?, companyName = ?, employmentStatus = ?, nationalId = ?, profilePictureUrl = ?, address = ? 
            WHERE id = ?`;
        values = [firstName, lastName, email, phone, dateOfBirth, gender, nationality, maritalStatus, education, job, companyName, employmentStatus, nationalId, profilePictureUrl, address, req.params.id];
    } else {
        // If no new picture, don't update the profilePictureUrl column
        sql = `
            UPDATE persons 
            SET firstName = ?, lastName = ?, email = ?, phone = ?, dateOfBirth = ?, gender = ?, nationality = ?, maritalStatus = ?, education = ?, job = ?, companyName = ?, employmentStatus = ?, nationalId = ?, address = ? 
            WHERE id = ?`;
        values = [firstName, lastName, email, phone, dateOfBirth, gender, nationality, maritalStatus, education, job, companyName, employmentStatus, nationalId, address, req.params.id];
    }

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Failed to update person in the database', error: err });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Person not found' });
        }
        res.status(200).json({ message: 'Person updated successfully' });
    });
});


// DELETE a person
app.delete('/api/persons/:id', (req, res) => {
    const sql = 'DELETE FROM persons WHERE id = ?';
    db.query(sql, [req.params.id], (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Failed to delete person', error: err });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Person not found' });
        }
        res.status(200).json({ message: 'Person deleted successfully' });
    });
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});

