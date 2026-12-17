Attribute VB_Name = "BatchExportTekeningenNaarPDF"
'
' Inventor 2024 VBA-macro — Batch-export open tekeningen naar PDF
' https://www.mechify.nl/cad/macros
'
' Wat: loopt door alle op dit moment geopende documenten, en exporteert
' elke tekening (.idw/.dwg) die al een bestandspad heeft naar PDF, naast
' het bestaande bestand, met dezelfde naam.
' Parts en assemblies worden overgeslagen.
' Basis-hulpmiddel, geen productiecode. Test eerst op een kopie.
'
' Installeren: Alt+F11 (VBA-editor) > Insert > Module > plak deze code.
'
Option Explicit

Sub BatchExportTekeningenNaarPDF()

    ' Vaste, door Autodesk gedocumenteerde AddIn-id van de PDF-vertaler.
    Dim oPDFAddIn As TranslatorAddIn
    ' ItemById RAISES wanneer de AddIn ontbreekt (geeft geen Nothing terug),
    ' dus zonder On Error is de melding hieronder onbereikbaar.
    On Error Resume Next
    Set oPDFAddIn = ThisApplication.ApplicationAddIns.ItemById("{0AC6FD96-2F4D-42CE-8BE0-8AEA580399E4}")
    On Error GoTo 0

    If oPDFAddIn Is Nothing Then
        MsgBox "PDF-vertaler niet gevonden. Controleer of deze AddIn actief is.", vbCritical
        Exit Sub
    End If

    Dim oDoc As Document
    Dim exported As Long
    Dim skipped As Long
    Dim failures As String
    exported = 0
    skipped = 0
    failures = ""

    ' Inventariseer alle doelen voordat de eerste export start.
    Dim targets As Object, fs As Object
    Set targets = CreateObject("Scripting.Dictionary")
    targets.CompareMode = vbTextCompare
    Set fs = CreateObject("Scripting.FileSystemObject")
    Dim candidate As String, destination As String
    For Each oDoc In ThisApplication.Documents
        If oDoc.DocumentType = kDrawingDocumentObject Then
            candidate = oDoc.FullFileName
            If InStrRev(candidate, ".") > 0 Then
                destination = Left(candidate, InStrRev(candidate, ".")) & "pdf"
                targets(destination) = CLng(targets(destination)) + 1
            End If
        End If
    Next oDoc

    For Each oDoc In ThisApplication.Documents
        If oDoc.DocumentType = kDrawingDocumentObject Then
            ExportOne oDoc, oPDFAddIn, targets, fs, exported, skipped, failures
        End If
    Next oDoc

    Dim msg As String
    msg = exported & " tekening(en) geëxporteerd naar PDF." & vbCrLf & _
          skipped & " overgeslagen."
    If Len(failures) > 0 Then
        msg = msg & vbCrLf & vbCrLf & "Meldingen:" & failures
    End If
    Debug.Print msg
    msg = msg & vbCrLf & "Details per tekening in VBA (Ctrl+G)."
    If Len(msg) > 900 Then msg = Left(msg, 900) & vbCrLf & "Volledig verslag in VBA (Ctrl+G)."
    MsgBox msg, vbInformation

End Sub

Private Sub ExportOne(ByVal oDoc As Document, ByVal oPDFAddIn As TranslatorAddIn, _
                      ByVal targets As Object, ByVal fs As Object, _
                      ByRef exported As Long, ByRef skipped As Long, ByRef failures As String)
    On Error GoTo ExportFailed
    Dim sourceName As String, docPath As String, pdfPath As String, reason As String
    sourceName = oDoc.DisplayName
    docPath = oDoc.FullFileName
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

    Dim oContext As TranslationContext, oOptions As NameValueMap, oData As DataMedium
    Set oContext = ThisApplication.TransientObjects.CreateTranslationContext
    oContext.Type = kFileBrowseIOMechanism
    Set oOptions = ThisApplication.TransientObjects.CreateNameValueMap
    Set oData = ThisApplication.TransientObjects.CreateDataMedium
    oData.FileName = pdfPath
    Dim hasOptions As Boolean
    hasOptions = oPDFAddIn.HasSaveCopyAsOptions(oDoc, oContext, oOptions)
    Call oPDFAddIn.SaveCopyAs(oDoc, oContext, oOptions, oData)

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
