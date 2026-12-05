Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot "..\frontend\public\samples"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function New-ParchiImage {
    param(
        [string]$FilePath,
        [string]$SupplierTitle,
        [string]$SupplierSub,
        [string]$BillNo,
        [string]$DateStr,
        [string]$CustomerLine,
        [array]$Rows,
        [string]$TotalText,
        [string]$FooterNote,
        [string]$StampText,
        [int]$Seed
    )

    $w = 900
    $h = 1120
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Wooden counter surface around paper slip
    $tableBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(219, 209, 193))
    $g.FillRectangle($tableBrush, 0, 0, $w, $h)

    # Slight paper drop shadow
    $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(65, 45, 35, 25))
    $g.FillRectangle($shadowBrush, 52, 46, $w - 92, $h - 82)

    # Warm cream wholesale cash-memo paper
    $paperBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(252, 248, 236))
    $g.FillRectangle($paperBrush, 40, 34, ($w - 92), ($h - 82))

    # Subtle paper grain speckles
    $rng = New-Object System.Random($Seed)
    $speckBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(18, 120, 95, 65))
    for ($i = 0; $i -lt 550; $i++) {
        $sx = $rng.Next(45, $w - 58)
        $sy = $rng.Next(40, $h - 56)
        $g.FillRectangle($speckBrush, $sx, $sy, 2, 2)
    }

    # Red printed cash-memo border & header lines
    $redPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 165, 38, 32), 2.5)
    $thinRule = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(115, 160, 145, 125), 1.2)
    $g.DrawRectangle($redPen, 62, 56, $w - 136, $h - 126)

    # Printed header
    $redBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(168, 36, 28))
    $darkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, 35, 30))
    $inkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(26, 56, 138))
    $alertInk = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 34, 24))

    $fontTitle = New-Object System.Drawing.Font("Georgia", 21, [System.Drawing.FontStyle]::Bold)
    $fontSub = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Regular)
    $fontMeta = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
    $fontHand = New-Object System.Drawing.Font("Segoe Print", 15, [System.Drawing.FontStyle]::Bold)
    $fontHandSm = New-Object System.Drawing.Font("Segoe Print", 13, [System.Drawing.FontStyle]::Bold)
    $fontHandTotal = New-Object System.Drawing.Font("Segoe Print", 18, [System.Drawing.FontStyle]::Bold)

    $centerFmt = New-Object System.Drawing.StringFormat
    $centerFmt.Alignment = [System.Drawing.StringAlignment]::Center
    $rightFmt = New-Object System.Drawing.StringFormat
    $rightFmt.Alignment = [System.Drawing.StringAlignment]::Far

    $g.DrawString("|| SHREE ||   CASH / CREDIT MEMO", $fontSub, $redBrush, ($w / 2), 68, $centerFmt)
    $g.DrawString($SupplierTitle, $fontTitle, $redBrush, ($w / 2), 96, $centerFmt)
    $g.DrawString($SupplierSub, $fontSub, $darkBrush, ($w / 2), 134, $centerFmt)

    $g.DrawLine($redPen, 62, 166, $w - 74, 166)

    # Bill No & Date
    $g.DrawString("Bill No:", $fontMeta, $darkBrush, 80, 178)
    $g.DrawString($BillNo, $fontHandSm, $inkBrush, 152, 173)
    $g.DrawString("Date:", $fontMeta, $darkBrush, 560, 178)
    $g.DrawString($DateStr, $fontHandSm, $inkBrush, 615, 173)

    $g.DrawString("M/s:", $fontMeta, $darkBrush, 80, 214)
    $g.DrawString($CustomerLine, $fontHandSm, $inkBrush, 130, 209)
    $g.DrawLine($redPen, 62, 248, $w - 74, 248)

    # Table Header
    $hdrBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(242, 232, 214))
    $g.FillRectangle($hdrBg, 64, 250, $w - 140, 40)
    $g.DrawString("Item / Particulars", $fontMeta, $redBrush, 80, 260)
    $g.DrawString("Qty", $fontMeta, $redBrush, 455, 260)
    $g.DrawString("Rate (Rs)", $fontMeta, $redBrush, 565, 260)
    $g.DrawString("Amount", $fontMeta, $redBrush, 795, 260, $rightFmt)
    $g.DrawLine($redPen, 62, 290, $w - 74, 290)

    # Vertical column dividers
    $g.DrawLine($thinRule, 442, 250, 442, 825)
    $g.DrawLine($thinRule, 552, 250, 552, 825)
    $g.DrawLine($thinRule, 682, 250, 682, 825)

    # Ruled rows + handwritten items
    $y = 310
    for ($r = 0; $r -lt 7; $r++) {
        $g.DrawLine($thinRule, 62, $y + 52, $w - 74, $y + 52)
        if ($r -lt $Rows.Count) {
            $row = $Rows[$r]
            $jitterY = $rng.Next(-2, 3)
            $g.DrawString($row.Item, $fontHand, $inkBrush, 78, $y + $jitterY)
            $g.DrawString($row.Qty, $fontHand, $inkBrush, 452, $y + $jitterY)
            $g.DrawString($row.Rate, $fontHand, $inkBrush, 564, $y + $jitterY)
            $g.DrawString($row.Amount, $fontHand, $inkBrush, 798, $y + $jitterY, $rightFmt)
        }
        $y += 72
    }

    # Total bar
    $g.DrawLine($redPen, 62, 825, $w - 74, 825)
    $g.DrawString("TOTAL BILL AMOUNT:", $fontMeta, $redBrush, 410, 845)
    $g.DrawString($TotalText, $fontHandTotal, $inkBrush, 798, 834, $rightFmt)
    $g.DrawLine($redPen, 62, 885, $w - 74, 885)

    # Handwritten note at bottom
    $g.DrawString($FooterNote, $fontHandSm, $alertInk, 80, 908)

    # Angled distributor stamp
    $state = $g.Save()
    $g.TranslateTransform(645, 975)
    $g.RotateTransform(-11)
    $stampPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(145, 175, 40, 32), 2.5)
    $g.DrawRectangle($stampPen, -105, -24, 210, 48)
    $fontStamp = New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($StampText, $fontStamp, $redBrush, 0, -10, $centerFmt)
    $g.Restore($state)

    $g.DrawString("E. & O.E.  |  Subject to Pune Jurisdiction", $fontSub, $darkBrush, 80, 998)

    $bmp.Save($FilePath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}

New-ParchiImage `
    -FilePath (Join-Path $outDir "sample-1-baner-kirana.png") `
    -SupplierTitle "MAHALAXMI WHOLESALE TRADERS" `
    -SupplierSub "Shop 42, Market Yard Gultekdi, Pune - 411037" `
    -BillNo "MY-4082" `
    -DateStr "05/12/2026" `
    -CustomerLine "Shree Ganesh Kirana, Baner Road" `
    -Rows @(
        @{ Item = "1. Fortune Sunflower Oil 1L"; Qty = "10 Ltr"; Rate = "154/-"; Amount = "1540.00" },
        @{ Item = "2. Toor Dal (Tur Dal) 1kg";   Qty = "8 kg";   Rate = "163/-"; Amount = "1304.00" },
        @{ Item = "3. Indrayani Rice 1kg";       Qty = "10 kg";  Rate = "68/-";  Amount = "680.00"  },
        @{ Item = "4. Loose Sugar (Sakhar) 1kg"; Qty = "10 kg";  Rate = "42/-";  Amount = "420.00"  },
        @{ Item = "5. Amul Butter 500g";         Qty = "4 pkt";  Rate = "278/-"; Amount = "1112.00" }
    ) `
    -TotalText "Rs 5,056/-" `
    -FooterNote "Note: Oil & Dal new mandi rate applied from 05 Dec." `
    -StampText "DELIVERED - BANER" `
    -Seed 101

New-ParchiImage `
    -FilePath (Join-Path $outDir "sample-2-hinjewadi-tiffin.png") `
    -SupplierTitle "SAHYADRI DAIRY & AGRO SUPPLY" `
    -SupplierSub "Phase 2 Road, Hinjewadi - Wakad, Pune - 411057" `
    -BillNo "SD-1194" `
    -DateStr "05/12/2026" `
    -CustomerLine "Shree Ganesh Kirana & Tiffin Supply" `
    -Rows @(
        @{ Item = "1. Fresh Malai Paneer 1kg";   Qty = "5 kg";   Rate = "395/-"; Amount = "1975.00" },
        @{ Item = "2. Chitale Milk 1L (Dudh)";   Qty = "12 Ltr"; Rate = "68/-";  Amount = "816.00"  },
        @{ Item = "3. Chitale Dahi 500g (Curd)"; Qty = "10 cup"; Rate = "55/-";  Amount = "550.00"  },
        @{ Item = "4. Chana Besan 1kg";          Qty = "4 kg";   Rate = "92/-";  Amount = "368.00"  }
    ) `
    -TotalText "Rs 3,709/-" `
    -FooterNote "EXPIRY ALERT: 10 Curd cups & 6L Milk use-by TODAY 9 PM!" `
    -StampText "COLD CHAIN DISPATCH" `
    -Seed 202

New-ParchiImage `
    -FilePath (Join-Path $outDir "sample-3-shivajinagar-retail.png") `
    -SupplierTitle "DECCAN GRAIN & KIRANA MART" `
    -SupplierSub "FC Road Lane 3, Shivajinagar, Pune - 411004" `
    -BillNo "DG-7721" `
    -DateStr "05/12/2026" `
    -CustomerLine "Shree Ganesh Kirana, Baner (Pune)" `
    -Rows @(
        @{ Item = "1. Groundnut Oil 1L (Tel)";   Qty = "6 Ltr";  Rate = "205/-"; Amount = "1230.00" },
        @{ Item = "2. Tea Powder 500g (Chaha)";  Qty = "6 pkt";  Rate = "245/-"; Amount = "1470.00" },
        @{ Item = "3. Chakki Atta 10kg Bag";     Qty = "4 bag";  Rate = "428/-"; Amount = "1712.00" },
        @{ Item = "4. Thick Poha 1kg";           Qty = "5 kg";   Rate = "56/-";  Amount = "280.00"  },
        @{ Item = "5. Kolhapuri Masala 250g";    Qty = "3 pkt";  Rate = "95/-";  Amount = "285.00"  }
    ) `
    -TotalText "Rs 4,977/-" `
    -FooterNote "UDHAAR NOTE: Kulkarni Mess Rs 1,850 overdue (14 days)" `
    -StampText "SHIVAJINAGAR DEPOT" `
    -Seed 303

Write-Output "GENERATED_SAMPLE_PNGS:"
Get-ChildItem $outDir | Select-Object Name, Length
