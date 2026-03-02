Write-Host "Installing MemoCulture dependencies..."
npm install

Write-Host "Generating Prisma client..."
npm run prisma:generate

Write-Host "Pushing PostgreSQL schema..."
npm run db:push

Write-Host "Seeding categories and badges..."
npm run db:seed

Write-Host "Done. Start development server with: npm run dev"
