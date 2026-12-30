// Sends a song request or a report to the database, where only leaders can read it.
// Old-style JavaScript on purpose (old iPads).
window.sendFeedback = function (item, done) {
  var x = new XMLHttpRequest();
  x.open('POST', 'https://stretford-uke-songbook-default-rtdb.europe-west1.firebasedatabase.app/feedback.json');
  x.timeout = 10000;
  x.onreadystatechange = function () {
    if (x.readyState === 4) done(x.status === 200);
  };
  item.at = { '.sv': 'timestamp' };      // the database's clock, not the device's
  x.send(JSON.stringify(item));
};
