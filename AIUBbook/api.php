<?php
/**
 * AIUBbook — API Router
 * সব CRUD request এখানে handle হয়
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/database.php';

$entity = $_GET['entity'] ?? '';
$action = $_GET['action'] ?? 'list';

$conn = getDB();

try {
    switch ($entity) {

        // ════════════════════════════════════════
        //  DEPARTMENT
        // ════════════════════════════════════════
        case 'department':
            if ($action === 'list') {
                $rows = dbFetchAll($conn,
                    "SELECT d.department_id, d.department_name,
                            COUNT(DISTINCT f.faculty_id) AS faculty_count,
                            COUNT(DISTINCT c.course_id)  AS course_count
                     FROM department d
                     LEFT JOIN faculty f ON f.department_id = d.department_id
                     LEFT JOIN course  c ON c.department_id = d.department_id
                     GROUP BY d.department_id, d.department_name
                     ORDER BY d.department_id");
                jsonOut($rows);
            }
            if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id']   ?? '');
                $name = trim($data['name'] ?? '');
                if (!$id || !$name) jsonOut(['error' => 'ID and Name required']);
                $check = dbFetchOne($conn, "SELECT department_id FROM department WHERE department_id = :id", [':id' => $id]);
                if ($check) jsonOut(['error' => 'Department ID already exists']);
                dbExecute($conn, "INSERT INTO department VALUES (:id, :name)", [':id' => $id, ':name' => $name]);
                jsonOut(['success' => true]);
            }
            if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                dbExecute($conn, "DELETE FROM department WHERE department_id = :id", [':id' => $id]);
                jsonOut(['success' => true]);
            }
            break;

        // ════════════════════════════════════════
        //  FACULTY
        // ════════════════════════════════════════
        case 'faculty':
            if ($action === 'list') {
                $deptId = $_GET['dept_id'] ?? '';
                if ($deptId) {
                    $rows = dbFetchAll($conn,
                        "SELECT * FROM faculty WHERE department_id = :dept ORDER BY faculty_id",
                        [':dept' => $deptId]);
                } else {
                    $rows = dbFetchAll($conn, "SELECT * FROM faculty ORDER BY department_id, faculty_id");
                }
                jsonOut($rows);
            }
            if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data   = json_decode(file_get_contents('php://input'), true);
                $id     = trim($data['id']     ?? '');
                $name   = trim($data['name']   ?? '');
                $phone  = trim($data['mobile'] ?? '');
                $email  = trim($data['email']  ?? '');
                $status = trim($data['status'] ?? 'Active');
                $deptId = trim($data['deptId'] ?? '');
                if (!$id || !$name || !$deptId) jsonOut(['error' => 'ID, Name, Department required']);
                dbExecute($conn,
                    "INSERT INTO faculty (faculty_id, faculty_name, phone_number, department_id, email, status)
                     VALUES (:id, :name, :phone, :dept, :email, :status)",
                    [':id'=>$id,':name'=>$name,':phone'=>$phone,':dept'=>$deptId,':email'=>$email,':status'=>$status]);
                jsonOut(['success' => true]);
            }
            if ($action === 'toggle_status' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                $fac  = dbFetchOne($conn, "SELECT status FROM faculty WHERE faculty_id = :id", [':id' => $id]);
                if (!$fac) jsonOut(['error' => 'Not found']);
                $newStatus = ($fac['status'] === 'Active') ? 'Leave' : 'Active';
                dbExecute($conn, "UPDATE faculty SET status = :s WHERE faculty_id = :id", [':s' => $newStatus, ':id' => $id]);
                jsonOut(['success' => true, 'new_status' => $newStatus]);
            }
            if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                dbExecute($conn, "DELETE FROM faculty WHERE faculty_id = :id", [':id' => $id]);
                jsonOut(['success' => true]);
            }
            break;

        // ════════════════════════════════════════
        //  COURSE
        // ════════════════════════════════════════
        case 'course':
            if ($action === 'list') {
                $deptId = $_GET['dept_id'] ?? '';
                if ($deptId) {
                    $rows = dbFetchAll($conn,
                        "SELECT * FROM course WHERE department_id = :dept ORDER BY course_id",
                        [':dept' => $deptId]);
                } else {
                    $rows = dbFetchAll($conn, "SELECT * FROM course ORDER BY course_id");
                }
                jsonOut($rows);
            }
            if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data     = json_decode(file_get_contents('php://input'), true);
                $id       = trim($data['id']       ?? '');
                $name     = trim($data['name']     ?? '');
                $prereq   = trim($data['prereq']   ?? '');
                $credit   = intval($data['credit'] ?? 3);
                $programs = trim($data['programs'] ?? '');
                $level    = trim($data['level']    ?? 'Undergraduate');
                $deptId   = trim($data['deptId']   ?? '');
                if (!$id || !$name || !$deptId) jsonOut(['error' => 'ID, Name, Department required']);
                dbExecute($conn,
                    "INSERT INTO course (course_id, course_name, department_id, prereq, credit, programs, level_type)
                     VALUES (:id, :name, :dept, :pre, :cred, :prog, :lvl)",
                    [':id'=>$id,':name'=>$name,':dept'=>$deptId,':pre'=>$prereq,':cred'=>$credit,':prog'=>$programs,':lvl'=>$level]);
                jsonOut(['success' => true]);
            }
            if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                dbExecute($conn, "DELETE FROM course WHERE course_id = :id", [':id' => $id]);
                jsonOut(['success' => true]);
            }
            break;

        // ════════════════════════════════════════
        //  BUILDING
        // ════════════════════════════════════════
        case 'building':
            if ($action === 'list') {
                jsonOut(dbFetchAll($conn, "SELECT * FROM building ORDER BY building_id"));
            }
            if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id']   ?? '');
                $name = trim($data['name'] ?? '');
                $type = trim($data['type'] ?? '');
                if (!$id || !$name) jsonOut(['error' => 'ID and Name required']);
                dbExecute($conn,
                    "INSERT INTO building VALUES (:id, :name, :type)",
                    [':id'=>$id,':name'=>$name,':type'=>$type]);
                jsonOut(['success' => true]);
            }
            if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                dbExecute($conn, "DELETE FROM building WHERE building_id = :id", [':id' => $id]);
                jsonOut(['success' => true]);
            }
            break;

        // ════════════════════════════════════════
        //  CLASSROOM
        // ════════════════════════════════════════
        case 'classroom':
            if ($action === 'list') {
                $rows = dbFetchAll($conn,
                    "SELECT r.classroom_id, r.capacity, r.building_id, b.building_name
                     FROM classroom r JOIN building b ON r.building_id = b.building_id
                     ORDER BY r.building_id, r.classroom_id");
                jsonOut($rows);
            }
            if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data       = json_decode(file_get_contents('php://input'), true);
                $id         = trim($data['id']         ?? '');
                $capacity   = intval($data['capacity'] ?? 0);
                $buildingId = trim($data['buildingId'] ?? '');
                if (!$id || !$buildingId) jsonOut(['error' => 'ID and Building required']);
                dbExecute($conn,
                    "INSERT INTO classroom VALUES (:id, :cap, :bld)",
                    [':id'=>$id,':cap'=>$capacity,':bld'=>$buildingId]);
                jsonOut(['success' => true]);
            }
            if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                dbExecute($conn, "DELETE FROM classroom WHERE classroom_id = :id", [':id' => $id]);
                jsonOut(['success' => true]);
            }
            break;

        // ════════════════════════════════════════
        //  CLASS SCHEDULE
        // ════════════════════════════════════════
        case 'schedule':
            if ($action === 'list') {
                $rows = dbFetchAll($conn,
                    "SELECT s.schedule_id, s.course_id, s.faculty_id, s.classroom_id,
                            TO_CHAR(s.schedule_date,'YYYY-MM-DD') AS schedule_date,
                            s.time_slot, s.status,
                            c.course_name, f.faculty_name
                     FROM class_schedule s
                     JOIN course  c ON s.course_id    = c.course_id
                     JOIN faculty f ON s.faculty_id   = f.faculty_id
                     ORDER BY s.schedule_date DESC");
                jsonOut($rows);
            }
            if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data        = json_decode(file_get_contents('php://input'), true);
                $courseId    = trim($data['courseId']    ?? '');
                $facultyId   = trim($data['facultyId']   ?? '');
                $classroomId = trim($data['classroomId'] ?? '');
                $date        = trim($data['date']        ?? '');
                $timeSlot    = trim($data['timeSlot']    ?? '');
                if (!$date) jsonOut(['error' => 'Date required']);
                // Auto-generate ID
                $last = dbFetchOne($conn,
                    "SELECT MAX(TO_NUMBER(REGEXP_SUBSTR(schedule_id,'[0-9]+'))) AS maxn FROM class_schedule");
                $newNum = str_pad(($last['maxn'] ?? 0) + 1, 3, '0', STR_PAD_LEFT);
                $newId  = 'SCH' . $newNum;
                dbExecute($conn,
                    "INSERT INTO class_schedule (schedule_id, course_id, faculty_id, classroom_id, schedule_date, time_slot, status)
                     VALUES (:sid, :cid, :fid, :rid, TO_DATE(:dt,'YYYY-MM-DD'), :ts, 'CONFIRMED')",
                    [':sid'=>$newId,':cid'=>$courseId,':fid'=>$facultyId,':rid'=>$classroomId,':dt'=>$date,':ts'=>$timeSlot]);
                jsonOut(['success' => true, 'id' => $newId]);
            }
            if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                dbExecute($conn, "DELETE FROM class_schedule WHERE schedule_id = :id", [':id' => $id]);
                jsonOut(['success' => true]);
            }
            break;

        // ════════════════════════════════════════
        //  EXAMINATION
        // ════════════════════════════════════════
        case 'examination':
            if ($action === 'list') {
                $rows = dbFetchAll($conn,
                    "SELECT e.exam_id, e.course_id, e.classroom_id,
                            TO_CHAR(e.exam_date,'YYYY-MM-DD') AS exam_date,
                            e.exam_time, c.course_name
                     FROM examination e
                     JOIN course c ON e.course_id = c.course_id
                     ORDER BY e.exam_date");
                jsonOut($rows);
            }
            if ($action === 'add' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data        = json_decode(file_get_contents('php://input'), true);
                $courseId    = trim($data['courseId']    ?? '');
                $classroomId = trim($data['classroomId'] ?? '');
                $date        = trim($data['date']        ?? '');
                $time        = trim($data['time']        ?? '');
                if (!$date) jsonOut(['error' => 'Date required']);
                $last = dbFetchOne($conn,
                    "SELECT MAX(TO_NUMBER(REGEXP_SUBSTR(exam_id,'[0-9]+'))) AS maxn FROM examination");
                $newNum = str_pad(($last['maxn'] ?? 0) + 1, 3, '0', STR_PAD_LEFT);
                $newId  = 'EXM' . $newNum;
                dbExecute($conn,
                    "INSERT INTO examination (exam_id, exam_date, course_id, classroom_id, exam_time)
                     VALUES (:eid, TO_DATE(:dt,'YYYY-MM-DD'), :cid, :rid, :et)",
                    [':eid'=>$newId,':dt'=>$date,':cid'=>$courseId,':rid'=>$classroomId,':et'=>$time]);
                jsonOut(['success' => true, 'id' => $newId]);
            }
            if ($action === 'update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data        = json_decode(file_get_contents('php://input'), true);
                $id          = trim($data['id']          ?? '');
                $classroomId = trim($data['classroomId'] ?? '');
                $date        = trim($data['date']        ?? '');
                $time        = trim($data['time']        ?? '');
                dbExecute($conn,
                    "UPDATE examination SET exam_date = TO_DATE(:dt,'YYYY-MM-DD'), classroom_id = :rid, exam_time = :et WHERE exam_id = :id",
                    [':dt'=>$date,':rid'=>$classroomId,':et'=>$time,':id'=>$id]);
                jsonOut(['success' => true]);
            }
            if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
                $data = json_decode(file_get_contents('php://input'), true);
                $id   = trim($data['id'] ?? '');
                dbExecute($conn, "DELETE FROM examination WHERE exam_id = :id", [':id' => $id]);
                jsonOut(['success' => true]);
            }
            break;

        // ════════════════════════════════════════
        //  DASHBOARD STATS
        // ════════════════════════════════════════
        case 'stats':
            $stats = [
                'departments' => dbFetchOne($conn, "SELECT COUNT(*) AS cnt FROM department")['cnt'] ?? 0,
                'courses'     => dbFetchOne($conn, "SELECT COUNT(*) AS cnt FROM course")['cnt']     ?? 0,
                'faculty'     => dbFetchOne($conn, "SELECT COUNT(*) AS cnt FROM faculty")['cnt']    ?? 0,
                'classrooms'  => dbFetchOne($conn, "SELECT COUNT(*) AS cnt FROM classroom")['cnt']  ?? 0,
            ];
            jsonOut($stats);
            break;

        default:
            jsonOut(['error' => 'Unknown entity: ' . $entity]);
    }
} catch (Exception $ex) {
    jsonOut(['error' => $ex->getMessage()]);
} finally {
    if ($conn) oci_close($conn);
}