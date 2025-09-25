<h1>🧾 ReceiptFi – Proof of Price on Aptos</h1>

<p>
  <strong>ReceiptFi</strong> is a decentralized application (dApp) built on the <strong>Aptos blockchain</strong> 
  that transforms everyday purchase receipts into liquid micro-assets.  
  It introduces the <strong>Proof of Price</strong> DePIN category, rewarding users for sharing their 
  real-world shopping receipts while enabling advertisers to purchase anonymized consumer data.
</p>

<h2>OUR CORE ARCHITECTURE </h2>
<p align="center">
  <img src="https://github.com/user-attachments/assets/a911092d-b7e6-45e6-bbc3-9e4026c8e392"  />
</p>

<hr />

<h2>🚀 Features</h2>
<ul>
  <li><strong>User Onboarding</strong> – Register on-chain with your wallet and maintain a profile with receipts & rewards</li>
  <li><strong>Receipts as Assets</strong> – Upload receipts (merchant, amount, category, location, hash) and earn RCPT tokens</li>
  <li><strong>RCPT Token</strong> – Native reward token, transferable between accounts, with supply & balances tracked on-chain</li>
  <li><strong>Data Marketplace</strong> – Advertisers can register and purchase anonymized data packages</li>
  <li><strong>Dashboard</strong> – View user profile, receipts, rewards, and marketplace insights</li>
</ul>

<hr />

<h2>🛠️ Tech Stack</h2>
<ul>
  <li><strong>Frontend:</strong> Next.js (App Router), TailwindCSS, TypeScript, Aptos Wallet Adapter</li>
  <li><strong>Smart Contracts:</strong> Move language (Modules: <code>receipt_core</code>, <code>rcpt_token</code>, <code>data_marketplace</code>)</li>
  <li><strong>Blockchain:</strong> Aptos Devnet using <a href="https://www.npmjs.com/package/@aptos-labs/ts-sdk">@aptos-labs/ts-sdk</a></li>
</ul>

<hr />

<h2>📂 Project Structure</h2>
<pre>
frontend/
 └── src/
     ├── app/               # Next.js pages
     │   ├── dashboard/
     │   ├── marketplace/
     │   ├── register/
     │   ├── upload/
     │   └── wrapped/
     ├── components/        # Reusable React components
     ├── lib/               # Blockchain interaction logic
     │   ├── aptos.ts       # Aptos client + contracts
     │   ├── wallet.ts      # Wallet integration
     │   └── analytics.ts   # (optional) Analytics helpers
     └── styles/            # Global styles
</pre>

<hr />

<h2>⚙️ Setup & Installation</h2>

<h3>1. Clone the repository</h3>
<pre><code>git clone https://github.com/&lt;your-username&gt;/receiptfi.git
cd receiptfi/frontend
</code></pre>

<h3>2. Install dependencies</h3>
<pre><code>npm install
</code></pre>

<h3>3. Configure Aptos</h3>
<p>Make sure you have <a href="https://aptos.dev/tools/aptos-cli/">Aptos CLI</a> installed.</p>
<pre><code>aptos move publish --profile devnet
</code></pre>
<p>Update <code>src/lib/aptos.ts</code> with your deployed module address:</p>
<pre><code>export const MODULE_ADDRESS = "0x&lt;your_devnet_address&gt;";
</code></pre>

<h3>4. Run the frontend</h3>
<pre><code>npm run dev
</code></pre>
<p>App will be live at: <a href="http://localhost:3000">http://localhost:3000</a></p>

<hr />

<h2>🔑 Key Contracts</h2>
<table>
  <tr>
    <th>Module</th>
    <th>Description</th>
  </tr>
  <tr>
    <td><code>receipt_core</code></td>
    <td>User registration & receipt submissions</td>
  </tr>
  <tr>
    <td><code>rcpt_token</code></td>
    <td>RCPT token ledger & transfers</td>
  </tr>
  <tr>
    <td><code>data_marketplace</code></td>
    <td>Advertiser registry & data sales</td>
  </tr>
</table>

<hr />

<h2>📌 Roadmap</h2>
<ul>
  <li>Add cryptographic hashing for receipts</li>
  <li>Support image uploads for verification</li>
  <li>Deploy to Testnet/Mainnet</li>
  <li>Governance & staking with RCPT</li>
</ul>

<hr />

<h2>🤝 Contributing</h2>
<p>
  Pull requests are welcome. For major changes, please open an issue first 
  to discuss what you would like to change.
</p>

<hr />

<h2>📜 License</h2>
<p>MIT License. See <a href="./LICENSE">LICENSE</a> for details.</p>
