$svc = Get-Content 'E:\新建文件夹\chain-sentinel\service.json' -Raw
& 'C:\Users\朱忠伟\.local\bin\onchainos.exe' agent validate-listing --role asp --name 'ChainSentinel' --description 'AI-powered on-chain security scanner. Detects rug pulls, honeypots, malicious contract patterns, and risky token approvals across Ethereum, BSC, Polygon, Arbitrum, and Base.' --service $svc
