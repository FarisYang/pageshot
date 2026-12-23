#!/bin/bash

make stop_rm
docker rmi $(docker images -qaf dangling=true)
make run
make logf
