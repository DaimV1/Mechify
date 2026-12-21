Attribute VB_Name = "ExporteerVlakPatroonNaarDXF"
' NIET VRIJGEGEVEN. Alleen op modelkopieen in SOLIDWORKS 2024 testen.
' Test gevouwen en vlak, onopgeslagen part, doelconflict, rebuild- en exportfouten.
' Controleer de oorspronkelijke configuratie, featurestatus en de geometrie van de DXF.
' API: https://help.solidworks.com/2024/english/api/sldworksapi/SolidWorks.Interop.sldworks~SolidWorks.Interop.sldworks.IPartDoc~ExportToDWG2.html
Option Explicit

Sub main()
    On Error GoTo Failed
    Dim app As SldWorks.SldWorks, model As SldWorks.ModelDoc2, part As SldWorks.PartDoc
    Dim feat As SldWorks.Feature, flat As SldWorks.Feature
    Dim fs As Object, docPath As String, target As String, stage As String, tempPath As String
    Dim checkState As Boolean, wasSuppressed As Boolean, problem As String, configName As String
    Dim bodies As Variant, body As SldWorks.Body2

    Set app = Application.SldWorks
    Set model = app.ActiveDoc
    If model Is Nothing Then Err.Raise 5, , "Open een plaatwerk-part."
    If model.GetType <> swDocPART Then Err.Raise 5, , "Geen part."
    Set part = model
    Set fs = CreateObject("Scripting.FileSystemObject")
    docPath = model.GetPathName
    If LCase$(fs.GetExtensionName(docPath)) <> "sldprt" Then Err.Raise 5, , "Sla eerst een part op."
    If Not fs.FileExists(docPath) Then Err.Raise 5, , "Geen opgeslagen bronbestand."
    If model.GetSaveFlag Then Err.Raise 5, , "Sla wijzigingen eerst op in een modelkopie."
    target = fs.BuildPath(fs.GetParentFolderName(docPath), fs.GetBaseName(docPath) & ".dxf")
    If fs.FileExists(target) Or fs.FolderExists(target) Then Err.Raise 5, , "Doel bestaat al."

    bodies = part.GetBodies2(swSolidBody, False)
    If Not IsArray(bodies) Then Err.Raise 5, , "Geen solid."
    If UBound(bodies) <> LBound(bodies) Then Err.Raise 5, , "Alleen een enkel plaatwerklichaam."
    Set body = bodies(LBound(bodies))
    If Not body.IsSheetMetal Then Err.Raise 5, , "Geen plaatwerk."
    Set feat = model.FirstFeature
    Do While Not feat Is Nothing
        If feat.GetTypeName2 = "FlatPattern" Then
            If Not flat Is Nothing Then Err.Raise 5, , "Meerdere uitslagen."
            Set flat = feat
        End If
        Set feat = feat.GetNextFeature
    Loop
    If flat Is Nothing Then Err.Raise 5, , "Geen uitslag gevonden."

    ' Alleen de tijdelijke map is een exportdoel. MoveFile overschrijft nooit een bestaand bestand.
    stage = fs.CreateFolder(fs.BuildPath(fs.GetParentFolderName(docPath), fs.GetTempName)).Path
    tempPath = fs.BuildPath(stage, "controle.dxf")
    configName = model.ConfigurationManager.ActiveConfiguration.Name
    wasSuppressed = flat.IsSuppressed
    checkState = True
    If Not model.EditRebuild3 Then Err.Raise 5, , "Herbouw mislukt."
    ' Geen handmatige ontvouwing. Bit 1 voor contour, bit 3 voor buiglijnen.
    If Not part.ExportToDWG2(tempPath, docPath, swExportToDWG_ExportSheetMetal, True, _
            Empty, False, False, 5, Empty) Then Err.Raise 5, , "DXF-export mislukt."
    If Not fs.FileExists(tempPath) Then Err.Raise 5, , "DXF ontbreekt."
    If fs.GetFile(tempPath).Size = 0 Then Err.Raise 5, , "Lege DXF."
    GoTo Finish
Failed:
    problem = Err.Number & " - " & Err.Description
    Resume Finish
Finish:
    On Error GoTo PublishFailed
    If checkState Then
        If Not RestoreState(model, flat, configName, wasSuppressed) Then
            problem = problem & vbCrLf & "Herstel model mislukt. Controleer het model voor opslaan."
        End If
    End If
    If problem = "" Then fs.MoveFile tempPath, target
    If stage <> "" Then
        If tempPath <> "" Then
            If fs.FileExists(tempPath) Then fs.DeleteFile tempPath
        End If
        RmDir stage
    End If
    If problem <> "" Then
        MsgBox problem, vbCritical
    Else
        MsgBox "Controleer voor gebruik de uitslag en buiglijnen in " & target, vbInformation
    End If
    Exit Sub
PublishFailed:
    MsgBox problem & vbCrLf & "Controleer doel en tijdelijke map " & stage & vbCrLf & Err.Description, vbCritical
End Sub

Private Function RestoreState(model As SldWorks.ModelDoc2, flat As SldWorks.Feature, _
        configName As String, wasSuppressed As Boolean) As Boolean
    On Error GoTo RestoreFailed
    If model.ConfigurationManager.ActiveConfiguration.Name <> configName Then
        If Not model.ShowConfiguration2(configName) Then Exit Function
    End If
    If flat.IsSuppressed <> wasSuppressed Then
        Dim action As Long
        action = IIf(wasSuppressed, swSuppressFeature, swUnSuppressFeature)
        If Not flat.SetSuppression2(action, swThisConfiguration, Empty) Then Exit Function
    End If
    If Not model.EditRebuild3 Then Exit Function
    RestoreState = (flat.IsSuppressed = wasSuppressed And model.ConfigurationManager.ActiveConfiguration.Name = configName)
    Exit Function
RestoreFailed:
    RestoreState = False
End Function
