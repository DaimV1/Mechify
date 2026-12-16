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
    Dim exported As Integer
    Dim skipped As Integer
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

            If oDoc.FullFileName = "" Or InStrRev(oDoc.FullFileName, ".") = 0 Then
                skipped = skipped + 1
            Else

                Dim pdfPath As String
                pdfPath = Left(oDoc.FullFileName, InStrRev(oDoc.FullFileName, ".")) & "pdf"

                If targets(pdfPath) <> 1 Or fs.FileExists(pdfPath) Or fs.FolderExists(pdfPath) Then
                    skipped = skipped + 1
                    failures = failures & vbCrLf & oDoc.FullFileName & " - doel bestaat of is dubbel"
                Else
                    Dim oContext As TranslationContext
                    Set oContext = ThisApplication.TransientObjects.CreateTranslationContext
                    oContext.Type = kFileBrowseIOMechanism

                    Dim oOptions As NameValueMap
                    Set oOptions = ThisApplication.TransientObjects.CreateNameValueMap

                    Dim oData As DataMedium
                    Set oData = ThisApplication.TransientObjects.CreateDataMedium
                    oData.FileName = pdfPath

                    If oPDFAddIn.HasSaveCopyAsOptions(oDoc, oContext, oOptions) Then
                        ' Standaardopties van de vertaler.
                    End If

                    On Error Resume Next
                    Call oPDFAddIn.SaveCopyAs(oDoc, oContext, oOptions, oData)
                    If Err.Number = 0 Then
                        exported = exported + 1
                        Debug.Print "PDF OK: " & pdfPath
                    Else
                        ' Bewaar WAAROM dit document faalde. Zonder dit wordt elke
                        ' oorzaak — vergrendeld bestand, ontbrekende referentie,
                        ' volle schijf — hetzelfde nietszeggende "overgeslagen".
                        skipped = skipped + 1
                        failures = failures & vbCrLf & "- " & oDoc.DisplayName & ": " & Err.Description
                        Err.Clear
                    End If
                    On Error GoTo 0
                End If

            End If

        End If

    Next oDoc

    Dim msg As String
    msg = exported & " tekening(en) geëxporteerd naar PDF." & vbCrLf & _
          skipped & " overgeslagen."
    If Len(failures) > 0 Then
        msg = msg & vbCrLf & vbCrLf & "Meldingen:" & failures
    End If
    Debug.Print msg
    If Len(msg) > 900 Then msg = Left(msg, 900) & vbCrLf & "Volledig verslag in VBA (Ctrl+G)."
    MsgBox msg, vbInformation

End Sub
