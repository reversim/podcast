# Transcript coverage report (2026-12-06)

Made with `gemini-3.8-flash` on the Batch API, in 10-minute parts (`scripts/transcribe-batch.py`). Summit audio posts are not transcribed here (the summit site has them).

- Transcripts: 458 (episodes 512 to 524 earlier, the rest in this backfill).
- Dead audio URL (HTTP 404), no transcript possible: 39.
- Audio that ffmpeg could not read: 1.
- Made, but one or more parts failed the check (a loop, or a missing part); not published: 28.
- No transcript for another reason: 0.

## Wrong audio URL in the post (found 2026-12-06)

Posts 412 and 413 have `audio_url: https://m.reversim.com/reversim131_uijet.mp3`, the file of episode 131. Their transcripts were copies of the 131 transcript. They are deleted. The audio of these two episodes on the site and in the feed is wrong. Ran must supply the correct audio files.

- 2021-06-412-serverless-at-via
- 2021-07-413-gitops-with-yaron-from-soluto

## Dead audio URL (404)

- 2009-01-1
- 2009-01-2
- 2009-01-3
- 2009-01-4
- 2009-02-5
- 2009-02-6
- 2009-02-7
- 2009-02-8-debugger
- 2009-03-10-sundaysky
- 2009-03-11
- 2009-03-12
- 2009-03-12_27
- 2009-03-9-tdd
- 2009-04-14-ruby-ob-rails
- 2009-04-15-aspnet
- 2009-04-16-scala
- 2009-04-17-key-value-databases
- 2009-04-19-php
- 2009-04-32-scalability
- 2009-05-20
- 2009-05-20-django
- 2009-05-22
- 2009-06-23
- 2009-06-23_24
- 2009-06-24
- 2009-06-25-data-centers
- 2009-07-25-mysql
- 2009-07-27-extjs
- 2009-07-29
- 2009-07-30-2
- 2009-08-31
- 2009-08-32-2
- 2009-08-33
- 2009-08-34
- 2009-09-35-open
- 2009-09-36
- 2020-08-394-rancher-with-lior-kesos
- 2021-09-420-bumpers-76
- 2022-02-434-parenting-and-managing-with-tony

## Audio that ffmpeg could not read

- 2020-02-385-bumpers-65

## Failed the check, not published

Decision (Ran, 2026-12-06): one retry only. The retry run hung while it prepared the audio and never submitted. These episodes stay without a transcript. Do not try again.

- 2020-08-395-securing-critical-infrastructure
- 2018-12-356-developers-for-ngo
- 2018-10-352-momento-with-genady-okrain
- 2016-03-294-fogcast-23-hachathons
- 2016-03-293-d-with-shahar-shemesh
- 2015-02-248-bumpers-20
- 2014-12-242-fogcast-15-api-versioning
- 2014-11-238-organizing-developer-events
- 2014-11-237-bumpers-17
- 2014-08-227-carburator-15-adrian-cockcroft
- 2014-05-217-fogcast-09-fullstack-devs
- 2014-03-207-fogcast-05-selecting-technology
- 2014-02-205-bumpers-12
- 2013-11-194-swagger
- 2013-03-169-carburetor-6-opsworks
- 2012-10-final-class-23-ides
- 2012-07-145-couchbase
- 2012-05-137-binpress
- 2011-12-122-algo-trading
- 2011-08-107-lambda
- 2011-03-096-web-performance
- 2010-12-086-software-axioms
- 2010-12-088-final-class-2
- 2010-10-082-scalebase
- 2010-08-074-startup-weekend
- 2010-06-063
- 2010-05-064-mobile-and-android
- 2010-01-53-cms

## Other (not yet run or not on the list)

