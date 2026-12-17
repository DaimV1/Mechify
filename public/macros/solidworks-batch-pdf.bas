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
    Dim exported As Long
    Dim skipped As Long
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
            ExportOne swDoc, targets, fs, exported, skipped, failures
        End If
        Set swDoc = swDoc.GetNext
    Loop

    Dim msg As String
    msg = exported & " tekening(en) geëxporteerd naar PDF." & vbCrLf & _
           skipped & " overgeslagen."
    If Len(failures) > 0 Then msg = msg & vbCrLf & "Meldingen:" & failures
    Debug.Print msg
    msg = msg & vbCrLf & "Details per tekening in VBA (Ctrl+G)."
    If Len(msg) > 900 Then msg = Left(msg, 900) & vbCrLf & "Volledig verslag in VBA (Ctrl+G)."
    MsgBox msg, vbInformation

End Sub

Private Sub ExportOne(ByVal swDoc As SldWorks.ModelDoc2, _
                      ByVal targets As Object, ByVal fs As Object, _
                      ByRef exported As Long, ByRef skipped As Long, ByRef failures As String)
    On Error GoTo ExportFailed
    Dim sourceName As String, docPath As String, pdfPath As String, reason As String
    sourceName = swDoc.GetTitle
    docPath = swDoc.GetPathName
    If InStrRev(docPath, ".") = 0 Then
        reason = "geen opgeslagen bronpad"
        GoTo ReportSkip
    End If
    sourceName = docPath
    pdfPath = Left(docPath, InStrRev(docPath, ".")) & "pdf"
    If targets(pdfPath) <> 1 Or fs.FileExists(pdfPath) Or fs.FolderExists(pdfPath) Then
        reason = "conflict: doel bestaat of is dubbel - " & pdfPath
        GoTo ReportSkip
    End If

    Dim saveErrors As Long, saveWarnings As Long, ok As Boolean
    ok = swDoc.Extension.SaveAs(pdfPath, swSaveAsCurrentVersion, swSaveAsOptions_Silent, Nothing, saveErrors, saveWarnings)
    If saveWarnings <> 0 Then
        failures = failures & vbCrLf & docPath & " - waarschuwing " & saveWarnings
        Debug.Print docPath & " - waarschuwing " & saveWarnings
    End If
    If Not ok Or saveErrors <> 0 Then
        reason = "exportfout (SolidWorks " & saveErrors & ")"
        GoTo ReportSkip
    End If

    If Not fs.FileExists(pdfPath) Then
        reason = "PDF ontbreekt na export"
        GoTo ReportSkip
    End If
    If fs.GetFile(pdfPath).Size = 0 Then
        reason = "lege PDF na export"
        GoTo ReportSkip
    End If
    exported = exported + 1
    Debug.Print "PDF geschreven: " & docPath & " -> " & pdfPath
    Exit Sub

ExportFailed:
    reason = "VBA " & Err.Number & " - " & Err.Description
    Resume ReportSkip

ReportSkip:
    skipped = skipped + 1
    Debug.Print sourceName & " - " & reason
    failures = failures & vbCrLf & sourceName & " - " & reason
End Sub
