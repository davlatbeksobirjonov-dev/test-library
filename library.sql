-- Active: 1740636785277@@127.0.0.1@3306@library
CREATE DATABASE library;

CREATE Table users(
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100),
    password VARCHAR(100),
    role ENUM('user', 'admin') DEFAULT('user')
);

SELECT * FROM users;

CREATE Table authors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    birth_year INT,
    country VARCHAR(100)
);

CREATE Table books (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100),
    description VARCHAR(100),
    genre VARCHAR(100),
    published_year INT,
    author_id INT,
    Foreign Key (author_id) REFERENCES authors(id)
);

CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    text VARCHAR(1000),
    user_id INT,
    book_id INT,
    Foreign Key (user_id) REFERENCES users(id),
    Foreign Key (book_id) REFERENCES books(id)
);

SELECT * FROM comments;


INSERT INTO authors (name, birth_year, country)
VALUES ("Abdulla Qodiriy", 1984, "Uzbekistan"), ("Cho'lpon", 1897, "Uzbekistan"), ("William Shakespeare", 1564, "England")

UPDATE users set role="admin" WHERE id = 5;



INSERT INTO books (title, description, genre, published_year, author_id)
VALUES
('Otgan kunlar', 'Roman about old Uzbek life', 'Roman', 1926, 1),
('Mehrobdan chayon', 'Love and society conflict', 'Roman', 1929, 1),
('Kelajak sari', 'Fictional future story', 'Fiction', 2020, 2),
('Yangi dunyo', 'Modern society thoughts', 'Essay', 2022, 2),
('Hamlet', 'Tragedy of Prince Hamlet', 'Tragedy', 1603, 3),
('Romeo and Juliet', 'Love tragedy story', 'Tragedy', 1597, 3),
('Dunyoning ishlari', 'Human emotions and life', 'Drama', 1982, 4),
('Ikki eshik orasi', 'Life and moral conflicts', 'Novel', 1983, 4);