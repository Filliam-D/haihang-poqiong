[CmdletBinding(DefaultParameterSetName = 'Deploy')]
param(
    [Parameter(ParameterSetName = 'Deploy')]
    [ValidatePattern('^[a-z0-9][a-z0-9-]*$')]
    [string] $Branch = 'showcase-preview',

    [Parameter(Mandatory, ParameterSetName = 'Prepare')]
    [string] $ManifestPath
)

$ErrorActionPreference = 'Stop'
$siteDirectory = Join-Path $PSScriptRoot 'docs'
$project = 'haihang-poqiong'
$wranglerPackage = 'wrangler@4.153.0'

foreach ($requiredFile in @('index.html', 'workbench.html', '404.html', 'overview/index.html')) {
    if (-not (Test-Path -LiteralPath (Join-Path $siteDirectory $requiredFile) -PathType Leaf)) {
        throw "Missing Pages file: $requiredFile"
    }
}

if ($PSCmdlet.ParameterSetName -eq 'Deploy') {
    & npx --yes --prefer-offline $wranglerPackage pages deploy $siteDirectory --project-name $project --branch $Branch
    if ($LASTEXITCODE -ne 0) {
        throw "Cloudflare Pages deployment failed (exit $LASTEXITCODE)."
    }
    return
}

# The Pages upload JWT is specific to this project's assets. The deployment
# itself uses the account connection, so the two calls have separate credentials.
$previousJwt = $env:CF_PAGES_UPLOAD_JWT
$previousToken = $env:CLOUDFLARE_API_TOKEN
try {
    if (-not $previousJwt) {
        $env:CF_PAGES_UPLOAD_JWT = Read-Host -Prompt 'Cloudflare Pages asset upload JWT' -MaskInput
    }
    if ($env:CF_PAGES_UPLOAD_JWT -notmatch '^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$') {
        throw 'Missing or invalid Pages asset upload JWT.'
    }
    # Wrangler's HTTP client also needs a credential before it sends the
    # request. The scoped JWT is valid for each request this command makes.
    $env:CLOUDFLARE_API_TOKEN = $env:CF_PAGES_UPLOAD_JWT
    & npx --yes --prefer-offline $wranglerPackage pages project upload $siteDirectory --output-manifest-path $ManifestPath
    if ($LASTEXITCODE -ne 0) {
        throw "Cloudflare Pages asset upload failed (exit $LASTEXITCODE)."
    }
} finally {
    $env:CF_PAGES_UPLOAD_JWT = $previousJwt
    $env:CLOUDFLARE_API_TOKEN = $previousToken
}
