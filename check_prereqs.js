const fs = require('fs');
const content = fs.readFileSync('C:\\Users\\manoh\\OneDrive\\Desktop\\DAS\\das-tracker\\src\\lib\\curriculum\\problems-sorted.json', 'utf8');
const emptyMatches = content.match(/"prerequisites": \[\]/g);
console.log('Empty prerequisites:', emptyMatches ? emptyMatches.length : 0);
const allMatches = content.match(/"prerequisites": \[/g);
console.log('All prerequisites entries:', allMatches ? allMatches.length : 0);
const totalProblems = content.match(/"id":/g);
console.log('Total problems:', totalProblems ? totalProblems.length : 0);