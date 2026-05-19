<?php

require 'db.php';

$conn = getDB();

if ($conn) {
    echo "Oracle Database Connected Successfully!";
} else {
    echo "Connection Failed!";
}