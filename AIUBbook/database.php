<?php
/**
 * AIUBbook — Oracle 10g Database Configuration
 * XAMPP + PHP OCI8
 *
 * SETUP STEPS:
 * 1. php.ini তে extension=php_oci8.dll (Windows) বা extension=oci8.so (Linux) enable করুন
 * 2. Oracle Instant Client PATH এ add করুন
 * 3. নিচের credentials আপনার Oracle 10g অনুযায়ী পরিবর্তন করুন
 */

define('ORA_USER', 'system');       // আপনার Oracle username
define('ORA_PASS', 'system');
define('ORA_HOST', 'localhost');
define('ORA_PORT', '1521');
define('ORA_SID',  'XE');          // Oracle 10g Express: XE | Standard: ORCL

/**
 * OCI8 Connection তৈরি করে
 * @return resource Oracle connection
 */
function getDB() {
    $dsn = ORA_HOST . ':' . ORA_PORT . '/' . ORA_SID;
    $conn = oci_connect(ORA_USER, ORA_PASS, $dsn, 'AL32UTF8');
    if (!$conn) {
        $e = oci_error();
        http_response_code(500);
        die(json_encode(['error' => 'DB Connection Failed: ' . $e['message']]));
    }
    return $conn;
}

/**
 * SELECT query চালায় এবং সব row array হিসেবে return করে
 */
function dbFetchAll($conn, $sql, $binds = []) {
    $stmt = oci_parse($conn, $sql);
    foreach ($binds as $key => &$val) {
    oci_bind_by_name($stmt, $key, $val);
}
    oci_execute($stmt);
    $rows = [];
    while ($row = oci_fetch_assoc($stmt)) {
        // Oracle column names uppercase → lowercase করি
        $rows[] = array_change_key_case($row, CASE_LOWER);
    }
    oci_free_statement($stmt);
    return $rows;
}

/**
 * Single row fetch
 */
function dbFetchOne($conn, $sql, $binds = []) {
    $rows = dbFetchAll($conn, $sql, $binds);
    return $rows[0] ?? null;
}

/**
 * INSERT / UPDATE / DELETE চালায়
 */
function dbExecute($conn, $sql, $binds = []) {
    $stmt = oci_parse($conn, $sql);
    foreach ($binds as $key => &$val) {
        oci_bind_by_name($stmt, $key, $val);
    }
    $result = oci_execute($stmt, OCI_COMMIT_ON_SUCCESS);
    oci_free_statement($stmt);
    return $result;
}

/**
 * JSON response পাঠায়
 */
function jsonOut($data) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}