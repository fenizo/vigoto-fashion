Set objShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Try to find node.exe in common locations
Dim nodePath
nodePath = ""

Dim paths(6)
paths(0) = "C:\Program Files\nodejs"
paths(1) = "C:\Program Files (x86)\nodejs"
paths(2) = objShell.ExpandEnvironmentStrings("%LOCALAPPDATA%\Programs\nodejs")
paths(3) = objShell.ExpandEnvironmentStrings("%APPDATA%\nvm\current")
paths(4) = objShell.ExpandEnvironmentStrings("%LOCALAPPDATA%\nvm\current")
paths(5) = objShell.ExpandEnvironmentStrings("%APPDATA%\npm")
paths(6) = "C:\nodejs"

Dim i
For i = 0 To 6
    If fso.FileExists(paths(i) & "\node.exe") Then
        nodePath = paths(i)
        Exit For
    End If
Next

' Also try PATH resolution via where command
If nodePath = "" Then
    Dim oExec
    Set oExec = objShell.Exec("cmd /c where node 2>nul")
    Dim output
    output = oExec.StdOut.ReadAll()
    output = Trim(output)
    If output <> "" Then
        Dim lines
        lines = Split(output, vbCrLf)
        If Len(lines(0)) > 0 Then
            nodePath = fso.GetParentFolderName(lines(0))
        End If
    End If
End If

If nodePath = "" Then
    MsgBox "Node.js not found! Please install Node.js from https://nodejs.org and try again.", 16, "Vigoto - Error"
    WScript.Quit 1
End If

' Get project root (folder this script is in)
Dim projectRoot
projectRoot = fso.GetParentFolderName(WScript.ScriptFullName)

' Kill any existing node server on port 4000
objShell.Run "taskkill /F /IM node.exe", 0, True
WScript.Sleep 1000

' Build and start command
Dim cmd
cmd = "cmd /k ""set PATH=%PATH%;" & nodePath & ";" & nodePath & "\..\npm && " & _
    "echo ===================================== && " & _
    "echo  VIGOTO - Building and Starting... && " & _
    "echo  Node.js found at: " & nodePath & " && " & _
    "echo ===================================== && " & _
    "echo. && " & _
    "echo [1/2] Installing and building server... && " & _
    "cd /d """ & projectRoot & "\server"" && " & _
    "npm install && " & _
    "npx tsc && " & _
    "echo. && " & _
    "echo [2/2] Installing and building frontend... && " & _
    "cd /d """ & projectRoot & "\client"" && " & _
    "npm install && " & _
    "npx vite build && " & _
    "echo. && " & _
    "echo Starting server... && " & _
    "cd /d """ & projectRoot & "\server"" && " & _
    "node dist/index.js"""

objShell.Run cmd, 1, False

' Wait 5 seconds then open browser
WScript.Sleep 5000
objShell.Run "http://localhost:4000"
