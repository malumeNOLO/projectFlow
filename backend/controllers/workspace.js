import Workspace from "../models/workspace.js";
import Project from "../models/project.js";
import Task from "../models/task.js";


const createWorkspace = async (req, res) => {
    try {
        const { name, description, color } = req.body;

        const workspace = await Workspace.create({
            username,
            description,
            color,
            owner: req.user._id,
            members: [
                {
                    user: req.user._id,
                    role: "manager"
                }
            ]
        });

        res.status(201).json(workspace);

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Internal server error",
        });
    }
};

const getWorkspaces = async (req, res) => {
    try {

        const workspaces = await Workspace.find({
            "members.user" :req.user._id,
        }).sort({ createdAt: -1 });

        res.status(200).json(workspaces);

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Internal server error",
        });
    }
};

const getWorkspaceDetails = async (req, res) => {
    try{
        const { workspaceId } = req.params;

        const workspace = await Workspace.findById(workspaceId).populate(
            "members.user", "username email profilePicture"
        );

        if(!workspace) {
            return res.status(404).json({
                message:"Workspace not found",
            });
        }

        res.status(200).json(workspace);
    } catch (error) {}
};

const getWorkspaceProjects = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const workspace = await Workspace.findOne({
            _id: workspaceId,
            "members.user": req.user._id,
        }).populate("members.user", "username email profilePicture");

        if (!workspace) {
            return res.status(404).json({
                message: "Workspace not found",
            });
        }

        const projects = await Project.find({
            _id: { $in: workspace.projects },
            isArchived: { $ne: true },
        })
           .populate("tasks", "status")
           .sort({ createdAt: -1 });

        res.status(200).json({projects, workspace });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
};

export { createWorkspace, getWorkspaces, getWorkspaceDetails, getWorkspaceProjects};