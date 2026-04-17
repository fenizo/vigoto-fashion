Set objShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Try to find mysql.exe
Dim mysqlPath
mysqlPath = ""

Dim paths(4)
paths(0) = "C:\Program Files\MySQL\MySQL Server 8.0\bin"
paths(1) = "C:\Program Files\MySQL\MySQL Server 8.4\bin"
paths(2) = "C:\xampp\mysql\bin"
paths(3) = "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin"
paths(4) = "C:\wamp64\bin\mysql\mysql8.0.31\bin"

Dim i
For i = 0 To 4
    If fso.FileExists(paths(i) & "\mysql.exe") Then
        mysqlPath = paths(i)
        Exit For
    End If
Next

If mysqlPath = "" Then
    MsgBox "MySQL not found. Please enter path to mysql.exe manually.", 16, "Error"
    WScript.Quit 1
End If

' Get project root
Dim projectRoot
projectRoot = fso.GetParentFolderName(WScript.ScriptFullName)

' Create SQL file to setup database
Dim sqlFile
sqlFile = projectRoot & "\setup-local-db.sql"

Dim sql
sql = "CREATE DATABASE IF NOT EXISTS vigoto CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" & vbCrLf
sql = sql & "USE vigoto;" & vbCrLf

Dim f
Set f = fso.CreateTextFile(sqlFile, True)
f.Write sql
f.Close

' Run mysql to create database (try no password first)
Dim cmd
cmd = "cmd /k """ & mysqlPath & "\mysql.exe"" -u root -e ""CREATE DATABASE IF NOT EXISTS vigoto CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; SELECT 'Database vigoto created OK' AS Status;"" && echo. && echo DB setup done! Now restart the server. && pause"

objShell.Run cmd, 1, False
