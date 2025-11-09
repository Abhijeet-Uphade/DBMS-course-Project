CREATE DATABASE bookingsystem;
USE bookingsystem;

-- Creates the User table
CREATE TABLE User (
    UserID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Email VARCHAR(100) NOT NULL UNIQUE,
    Phone VARCHAR(15) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    Role VARCHAR(10) NOT NULL DEFAULT 'user' CHECK (Role IN ('user', 'admin'))
);

-- Creates the Movie table
CREATE TABLE Movie (
    MovieID INT PRIMARY KEY AUTO_INCREMENT,
    Title VARCHAR(255) NOT NULL,
    Synopsis TEXT,
    Genre VARCHAR(50),
    Language VARCHAR(50),
    Duration INT, -- Duration in minutes
    TrailerURL VARCHAR(255),
    AverageRating DECIMAL(3, 1) DEFAULT 0.0
);

-- Creates the Theater table
CREATE TABLE Theater (
    TheaterID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Location VARCHAR(255),
    City VARCHAR(100)
);

-- Creates the Venue table
CREATE TABLE Venue (
    VenueID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Location VARCHAR(255),
    Description TEXT,
    Capacity INT,
    PricePerSlot DECIMAL(10, 2),
    VenuePhotos TEXT -- Storing URLs as comma-separated text
);

-- Creates the MovieHall table, linked to a Theater
CREATE TABLE MovieHall (
    MovieHallID INT PRIMARY KEY AUTO_INCREMENT,
    TheaterID INT NOT NULL,
    HallName VARCHAR(50) NOT NULL,
    TotalSeats INT,
    FOREIGN KEY (TheaterID) REFERENCES Theater(TheaterID) ON DELETE CASCADE
    -- If a theater is deleted, its halls are deleted
);

-- Creates the Seat table, linked to a MovieHall
CREATE TABLE Seat (
    SeatID INT PRIMARY KEY AUTO_INCREMENT,
    MovieHallID INT NOT NULL,
    SeatRow CHAR(2) NOT NULL,
    SeatNumber INT NOT NULL,
    UNIQUE(MovieHallID, SeatRow, SeatNumber), -- Ensures no duplicate seats in a hall
    FOREIGN KEY (MovieHallID) REFERENCES MovieHall(MovieHallID) ON DELETE CASCADE
    -- If a hall is deleted, its seats are deleted
);

-- Creates the Showtime (junction) table
CREATE TABLE Showtime (
    ShowtimeID INT PRIMARY KEY AUTO_INCREMENT,
    MovieID INT NOT NULL,
    MovieHallID INT NOT NULL,
    StartTime DATETIME NOT NULL,
    PricePerSeat DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (MovieID) REFERENCES Movie(MovieID) ON DELETE CASCADE,
    -- If a movie is removed, its showtimes are removed
    FOREIGN KEY (MovieHallID) REFERENCES MovieHall(MovieHallID) ON DELETE CASCADE
    -- If a hall is removed, its showtimes are removed
);

-- Creates the Booking (receipt) table
CREATE TABLE Booking (
    BookingID INT PRIMARY KEY AUTO_INCREMENT,
    UserID INT NOT NULL,
    ShowtimeID INT NOT NULL,
    BookingTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    TotalPrice DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (UserID) REFERENCES User(UserID) ON DELETE RESTRICT,
    -- Don't delete a user if they have bookings
    FOREIGN KEY (ShowtimeID) REFERENCES Showtime(ShowtimeID) ON DELETE RESTRICT
    -- Don't delete a showtime if it has bookings
);

-- Links a Booking to the specific Seats
CREATE TABLE BookingDetails (
    BookingID INT NOT NULL,
    SeatID INT NOT NULL,
    PRIMARY KEY (BookingID, SeatID), -- Composite Primary Key
    FOREIGN KEY (BookingID) REFERENCES Booking(BookingID) ON DELETE CASCADE,
    -- If a booking is deleted, delete its seat details
    FOREIGN KEY (SeatID) REFERENCES Seat(SeatID) ON DELETE RESTRICT
    -- Don't delete a seat if it's part of a booking
);

-- Creates the Review table
CREATE TABLE Review (
    ReviewID INT PRIMARY KEY AUTO_INCREMENT,
    UserID INT,
    MovieID INT NOT NULL,
    Rating INT NOT NULL CHECK (Rating >= 1 AND Rating <= 5),
    Comment TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES User(UserID) ON DELETE SET NULL,
    -- If user is deleted, keep the review but set user to 'null'
    FOREIGN KEY (MovieID) REFERENCES Movie(MovieID) ON DELETE CASCADE
    -- If movie is deleted, delete its reviews
);

-- Creates the VenueBooking table
CREATE TABLE VenueBooking (
    VenueBookingID INT PRIMARY KEY AUTO_INCREMENT,
    UserID INT NOT NULL,
    VenueID INT NOT NULL,
    EventDate DATE NOT NULL,
    StartTime TIME NOT NULL,
    EndTime TIME NOT NULL,
    EventType VARCHAR(100),
    GuestCount INT,
    FOREIGN KEY (UserID) REFERENCES User(UserID) ON DELETE RESTRICT,
    -- Don't delete a user if they have venue bookings
    FOREIGN KEY (VenueID) REFERENCES Venue(VenueID) ON DELETE RESTRICT
    -- Don't delete a venue if it has bookings
);