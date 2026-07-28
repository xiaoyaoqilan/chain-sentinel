require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { TokenAnalyzer } = require('./analyzers/token-analyzer');
const { WalletAnalyzer } = require('./analyzers/wallet-analyzer');
const { ApprovalMonitor } = require('./analyzers/approval-monitor');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const tokenAnalyzer = new TokenAnalyzer();
const walletAnalyzer = new WalletAnalyzer();
const approvalMonitor = new ApprovalMonitor();

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ChainSentinel', version: '1.0.0' });
});

// Analyze a token contract for rug pull / honeypot indicators
app.post('/api/analyze/token', async (req, res) => {
  try {
    const { address, chain = 'ethereum' } = req.body;
    if (!address) return res.status(400).json({ error: 'Token address required' });
    const result = await tokenAnalyzer.analyze(address, chain);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Analyze a wallet address for suspicious activity
app.post('/api/analyze/wallet', async (req, res) => {
  try {
    const { address, chain = 'ethereum' } = req.body;
    if (!address) return res.status(400).json({ error: 'Wallet address required' });
    const result = await walletAnalyzer.analyze(address, chain);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Check token approvals for a wallet (detect unlimited approvals)
app.post('/api/analyze/approvals', async (req, res) => {
  try {
    const { address, chain = 'ethereum' } = req.body;
    if (!address) return res.status(400).json({ error: 'Wallet address required' });
    const result = await approvalMonitor.checkApprovals(address, chain);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Full security scan - combines all analyzers
app.post('/api/scan', async (req, res) => {
  try {
    const { address, chain = 'ethereum' } = req.body;
    if (!address) return res.status(400).json({ error: 'Address required' });

    const isContract = await tokenAnalyzer.isContract(address, chain);
    let result;

    if (isContract) {
      result = await tokenAnalyzer.analyze(address, chain);
      result.type = 'token';
    } else {
      const [walletResult, approvalResult] = await Promise.all([
        walletAnalyzer.analyze(address, chain),
        approvalMonitor.checkApprovals(address, chain)
      ]);
      result = { ...walletResult, approvals: approvalResult, type: 'wallet' };
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`ChainSentinel running on http://localhost:${PORT}`);
});

module.exports = app;
