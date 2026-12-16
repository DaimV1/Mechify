Attribute VB_Name = "BatchExportTekeningenNaarPDF"
'
' SolidWorks 2024 VBA-macro — Batch-export open tekeningen naar PDF
' https://www.mechify.nl/cad/macros
'
' Wat: loopt door alle op dit moment geopende documenten, en exporteert
' elke tekening (.SLDDRW) die al een bestandspad heeft naar PDF, naast
' het bestaande bestand, met dezelfde naam.
' Parts en assemblies worden overgeslagen.
' Basis-hulpmiddel, geen productiecode. Test eerst op een kopie.
'
' Installeren: Tools > Macro > New, plak deze code in de module (of
' importeer dit .bas-bestand direct via VBA-editor > File > Import File).
'
Option Explicit

Dim swApp As SldWorks.SldWorks

Sub main()

    Set swApp = Application.SldWorks

    Dim swDoc As SldWorks.ModelDoc2
    Set swDoc = swApp.GetFirstDocument

    Dim failures As String
    Dim exported As Integer
    Dim skipped As Integer
    exported = 0
    skipped = 0

    ' Inventariseer alle doelen voordat de eerste export start.
    Dim targets As Object, fs As Object
    Set targets = CreateObject("Scripting.Dictionary")
    targets.CompareMode = vbTextCompare
    Set fs = CreateObject("Scripting.FileSystemObject")
    Dim candidate As String, destination As String
    Do While Not swDoc Is Nothing
        If swDoc.GetType = swDocDRAWING Then
            candidate = swDoc.GetPathName
            If InStrRev(candidate, ".") > 0 Then
                destination = Left(candidate, InStrRev(candidate, ".")) & "pdf"
                targets(destination) = CLng(targets(destination)) + 1
            End If
        End If
        Set swDoc = swDoc.GetNext
    Loop
    Set swDoc = swApp.GetFirstDocument

    Do While Not swDoc Is Nothing

        If swDoc.GetType = swDocDRAWING Then

            Dim docPath As String
            docPath = swDoc.GetPathName

            If docPath = "" Or InStrRev(docPath, ".") = 0 Then
                skipped = skipped + 1
            Else
                Dim pdfPath As String
                pdfPath = Left(docPath, InStrRev(docPath, ".")) & "pdf"

                If targets(pdfPath) <> 1 Or fs.FileExists(pdfPath) Or fs.FolderExists(pdfPath) Then
                    skipped = skipped + 1
                    failures = failures & vbCrLf & swDoc.GetPathName & " - doel bestaat of is dubbel"
                Else
                    Dim saveErrors As Long
                    Dim saveWarnings As Long
                    Dim ok As Boolean

                    ' Eén beschadigd of vergrendeld document mag de rest van de
                    ' batch niet afbreken — vang fouten per document af, net als
                    ' de Inventor-twin.
                    On Error Resume Next
                    saveErrors = 0
                    saveWarnings = 0
                    ok = swDoc.Extension.SaveAs(pdfPath, swSaveAsCurrentVersion, swSaveAsOptions_Silent, Nothing, saveErrors, saveWarnings)
                    If Err.Number <> 0 Then
                        ok = False
                        Err.Clear
                    End If
                    On Error GoTo 0

                    If saveWarnings <> 0 Then
                        failures = failures & vbCrLf & pdfPath & " - waarschuwing " & saveWarnings
                    End If
                    If ok And saveErrors = 0 Then
                        exported = exported + 1
                        Debug.Print "PDF OK: " & pdfPath
                    Else
                        failures = failures & vbCrLf & pdfPath & " - exportfout " & saveErrors
                        skipped = skipped + 1
                    End If
                End If
            End If

        End If

        Set swDoc = swDoc.GetNext

    Loop

    Dim msg As String
    msg = exported & " tekening(en) geëxporteerd naar PDF." & vbCrLf & _
           skipped & " overgeslagen."
    If Len(failures) > 0 Then msg = msg & vbCrLf & "Meldingen:" & failures
    Debug.Print msg
    If Len(msg) > 900 Then msg = Left(msg, 900) & vbCrLf & "Volledig verslag in VBA (Ctrl+G)."
    MsgBox msg, vbInformation

End Sub
