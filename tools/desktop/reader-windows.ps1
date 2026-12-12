# Read only the fresh local node's own window. Never enumerate the desktop, send input or change focus.
using namespace System.Windows.Automation
$ErrorActionPreference = 'Stop'

try {
  $app = Get-Process -Id ([int]$env:MANENT_READER_PID)
  $started = ([DateTimeOffset]$app.StartTime).ToUnixTimeMilliseconds()
  if ($started -gt [long]$env:MANENT_READER_STARTED -or
      !$app.Path.StartsWith($env:MANENT_READER_ROOT, [StringComparison]::OrdinalIgnoreCase)) {
    exit 2
  }
} catch { exit 2 }

try {
  Add-Type -AssemblyName UIAutomationClient
  Add-Type -AssemblyName UIAutomationTypes
  $expected = ConvertFrom-Json -InputObject $env:MANENT_READER_CONTROLS
  $owner = [PropertyCondition]::new([AutomationElement]::ProcessIdProperty, $app.Id)
  $radio = [PropertyCondition]::new([AutomationElement]::ControlTypeProperty, [ControlType]::RadioButton)
  $button = [PropertyCondition]::new([AutomationElement]::ControlTypeProperty, [ControlType]::Button)
  $filter = [AndCondition]::new($owner, [OrCondition]::new($radio, $button))
  # The window can still be appearing, and a provider can need time after its first query.
  $rows = @()
  for ($attempt = 0; $attempt -lt 8; $attempt++) {
    if ($attempt -gt 0) { Start-Sleep -Milliseconds 200 }
    $app.Refresh()
    $handle = $app.MainWindowHandle
    if ($handle -eq [IntPtr]::Zero) { continue }
    $window = [AutomationElement]::FromHandle($handle)
    if ($window.Current.ProcessId -ne $app.Id) { exit 2 }
    $rows = @(
      foreach ($control in $window.FindAll([TreeScope]::Descendants, $filter)) {
        $current = $control.Current
        if ($current.ProcessId -ne $app.Id) { continue }
        if ($current.ControlType -eq [ControlType]::RadioButton) { $role = 'RadioButton' }
        elseif ($current.ControlType -eq [ControlType]::Button) { $role = 'Button' }
        else { continue }
        $name = ($current.Name -replace '\s+', ' ').Trim()
        foreach ($item in $expected) {
          if ($role -cne $item.role -or ($name -cne $item.name -and $name -cne $item.fullName)) { continue }
          $selected = $null
          if ($role -eq 'RadioButton') {
            $value = $control.GetCurrentPropertyValue([SelectionItemPattern]::IsSelectedProperty, $true)
            if ($value -is [bool]) { $selected = $value }
          }
          @{ role = $role; name = $item.name; selected = $selected; focusable = $current.IsKeyboardFocusable }
          break
        }
      }
    )
    if ($rows.Count -ge 6) { break }
  }
  if ($handle -eq [IntPtr]::Zero) { exit 3 }
  $json = ConvertTo-Json -InputObject $rows -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)
  [Console]::OpenStandardOutput().Write($bytes, 0, $bytes.Length)
} catch { exit 4 }
