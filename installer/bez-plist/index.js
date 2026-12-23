'use strict';
const no = () => { throw new Error('plist: budowanie na macOS nie jest obsługiwane'); };
exports.parse = no; exports.build = no;
