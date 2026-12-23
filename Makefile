SHELL := /bin/sh

PROJECT := pageshot
CONTAINER_NAME := pageshot
IMAGE_NAME := bkvision/pageshot
PORT := 5050
ENV_FILE := .env

LOCALPATH := .

.PHONY: clean help logf run

build:
	docker build -t ${IMAGE_NAME} .

stop_rm: stop
	docker rm ${CONTAINER_NAME}

stop_rmi: stop_rm
	docker rmi ${IMAGE_NAME}

stop:
	docker stop ${CONTAINER_NAME}

start:
	docker start ${CONTAINER_NAME}

restart:
	docker restart ${CONTAINER_NAME}

logf:
	docker logs -f ${CONTAINER_NAME}

before_run: build
	mkdir -p ${CONTAINER_NAME}

run: before_run
	docker run -idt --name ${CONTAINER_NAME} -p ${PORT}:${PORT} --env-file ${ENV_FILE} -v ${PWD}/${CONTAINER_NAME}:/app/data ${IMAGE_NAME}

clean:
	git clean -fdx -e .idea -e node_modules -e ${CONTAINER_NAME}

help:
	@echo '-----------tips------------'
	@echo 'PROJECT:' $(PROJECT)
	@echo 'CONTAINER_NAME:' $(CONTAINER_NAME)
	@echo 'IMAGE_NAME:' $(IMAGE_NAME)
	@echo 'docker rm `docker ps -a -q`'
	@echo 'docker rmi `docker images -a -q -f dangling=true`'
